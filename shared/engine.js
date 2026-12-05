/* Ithacare demo engine: extraction -> personal graph -> gaps, summaries, matching.
   Condition-agnostic: nothing here knows about any specific disease. */
(function (I) {
  const DAY = 86400000;
  const d = (s) => new Date(s + 'T12:00:00');
  I.daysBetween = (a, b) => Math.round((d(b) - d(a)) / DAY);
  I.fmtDate = (s, opts) => d(s).toLocaleDateString('en-GB', opts || { day: 'numeric', month: 'short', year: 'numeric' });

  I.TYPES = {
    diagnosis: { label: 'Diagnosis', plural: 'Diagnoses' },
    symptom: { label: 'Symptom', plural: 'Symptoms' },
    test: { label: 'Test', plural: 'Tests' },
    referral: { label: 'Referral', plural: 'Referrals' },
    medicine: { label: 'Medicine', plural: 'Medicines' },
    trial: { label: 'Trial', plural: 'Trials' },
    note: { label: 'Family note', plural: 'Family notes' },
    clinician: { label: 'Clinician', plural: 'Care team' }
  };
  I.SCOPES = { care: 'Care team', trial: 'Trial team', peer: 'Peer matching', research: 'Research' };

  /* ---------- compile lexicon (+ trials as entries) ---------- */
  const LEX = I.LEXICON.concat(I.TRIALS.map((t) => ({ type: 'trial', label: t.short + ' study', code: t.id, plain: 'the ' + t.short + ' study', p: [t.short.replace('-', '[- ]?')] })));
  LEX.forEach((e) => { e.re = e.p.map((s) => new RegExp(s, 'i')); });

  const RANK = {
    referral: { requested: 1, 'not booked': 1, booked: 2, attended: 3 },
    test: { mentioned: 0, requested: 1, 'awaiting result': 2, 'result: normal': 3, 'result available': 3 },
    diagnosis: { mentioned: 0, suspected: 1, confirmed: 2 },
    symptom: { possible: 1, reported: 2 },
    medicine: { taking: 1, started: 2, stopped: 3 },
    trial: { mentioned: 0, discussed: 1, enrolled: 2 }
  };

  function inferStatus(type, s) {
    const t = s.toLowerCase();
    if (type === 'test') {
      if (/await|pending|still waiting|not yet back/.test(t)) return 'awaiting result';
      if (/\bnormal\b|unremarkable/.test(t)) return 'result: normal';
      if (/showed|showing|found|confirm|raised|reported/.test(t)) return 'result available';
      if (/request|refer|arrange|booked|sent|planned/.test(t)) return 'requested';
      return 'mentioned';
    }
    if (type === 'referral') {
      if (/not (?:yet )?(?:been )?booked|still waiting|chase/.test(t)) return 'not booked';
      if (/\bsaw\b|\bseen\b|attended/.test(t)) return 'attended';
      if (/booked/.test(t)) return 'booked';
      return 'requested';
    }
    if (type === 'symptom') return /could be|possible|query|suspected|may be/.test(t) ? 'possible' : 'reported';
    if (type === 'diagnosis') {
      if (/suspect|possible|query|could be/.test(t)) return 'suspected';
      if (/confirm|diagnosis of|consistent/.test(t)) return 'confirmed';
      return 'mentioned';
    }
    if (type === 'medicine') {
      if (/\bstop/.test(t)) return 'stopped';
      if (/start|prescrib|commenc/.test(t)) return 'started';
      return 'taking';
    }
    if (type === 'trial') {
      if (/enrol/.test(t)) return 'enrolled';
      if (/discuss|eligib|consider/.test(t)) return 'discussed';
      return 'mentioned';
    }
    return 'noted';
  }
  const REFERRAL_TRIGGER = /refer|appointment|\bseen\b|\bsaw\b|booked|attended|clinic/i;
  const NEGATION = /\b(no|not|denies|without|never)\b[^,;]*$/i;

  function sentences(text) {
    const out = []; const re = /[^.!?\n]+[.!?]?/g; let m;
    while ((m = re.exec(text))) { if (m[0].trim()) out.push({ s: m[0], start: m.index }); }
    return out;
  }
  function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

  /* Extract structured facts from one letter. Returns facts with source spans. */
  I.extract = function (text, doc) {
    const facts = []; const byKey = {};
    sentences(text).forEach(({ s, start }) => {
      LEX.forEach((e) => {
        for (const re of e.re) {
          const m = re.exec(s);
          if (!m) continue;
          if (NEGATION.test(s.slice(Math.max(0, m.index - 30), m.index))) break;
          if (e.type === 'referral' && !REFERRAL_TRIGGER.test(s)) break;
          const key = e.type + ':' + (/^(HP|ORPHA|DEMO)/.test(e.code) ? e.code : e.label);
          const status = inferStatus(e.type, s);
          const conf = Math.min(0.98, (status === 'mentioned' ? 0.74 : 0.84) + (hash(key + s) % 13) / 100);
          let dose = null;
          if (e.type === 'medicine') { const dm = s.match(/\d+(?:\.\d+)?\s?(?:mg|mcg|ml)(?: [a-z ]*?(?:daily|bedtime|night))?|(?:one|two) sachets? (?:daily|twice daily)/i); dose = dm ? dm[0] : null; }
          const f = { key, type: e.type, label: e.label, code: e.code, plain: e.plain, about: e.about || [], status, dose, sentence: s.trim(), start: start + m.index, end: start + m.index + m[0].length, conf, doc: doc && doc.id };
          const prev = byKey[key];
          if (prev) { const r = RANK[e.type] || {}; if ((r[status] || 0) >= (r[prev.status] || 0)) { prev.status = status; prev.sentence = f.sentence; } }
          else { byKey[key] = f; facts.push(f); }
          break;
        }
      });
    });
    return facts;
  };

  /* ---------- Build the personal graph for a family + its runtime state ---------- */
  I.buildGraph = function (fam, fs) {
    const nodes = {}; const edges = [];
    const docs = fam.docs.concat(fam.newDocs.filter((x) => fs.added.includes(x.id)), fs.customDocs || [])
      .slice().sort((a, b) => a.date.localeCompare(b.date));
    const docById = {}; docs.forEach((x) => { docById[x.id] = x; });

    const clinicians = {};
    docs.forEach((doc) => {
      const cid = 'clinician:' + doc.author;
      if (!clinicians[cid]) clinicians[cid] = { id: cid, type: 'clinician', label: doc.author, plain: doc.role, code: doc.org, status: doc.role, date: doc.date, updated: doc.date, sources: [], scopes: ['care'] };
      clinicians[cid].sources.push({ doc: doc.id, sentence: 'Author of "' + doc.title + '"', conf: 1, by: 'document' });
      const rejected = (fs.rejected && fs.rejected[doc.id]) || [];
      I.extract(doc.text, doc).forEach((f) => {
        if (rejected.includes(f.key)) return;
        const id = f.key;
        let n = nodes[id];
        const src = { doc: doc.id, sentence: f.sentence, start: f.start, end: f.end, conf: f.conf, by: 'AI', status: f.status };
        if (!n) {
          n = nodes[id] = { id, type: f.type, label: f.label, code: f.code, plain: f.plain, about: f.about, status: f.status, dose: f.dose, date: doc.date, updated: doc.date, sources: [src],
            verified: fam.docs.some((x) => x.id === doc.id), scopes: f.type === 'trial' || f.type === 'diagnosis' ? ['care', 'trial'] : ['care', 'trial', 'peer'] };
        } else {
          n.sources.push(src);
          const r = RANK[f.type] || {};
          if ((r[f.status] || 0) >= (r[n.status] || 0)) n.status = f.status;
          if (f.dose) n.dose = f.dose;
          n.updated = doc.date;
        }
        edges.push({ from: cid, to: id, rel: 'NOTED_BY' });
      });
    });

    // family notes (seed + added)
    fam.notes.concat(fs.notes || []).forEach((nt, i) => {
      const id = 'note:' + i;
      nodes[id] = { id, type: 'note', label: nt.text.length > 34 ? nt.text.slice(0, 32) + '…' : nt.text, plain: nt.text, about: nt.about || [], code: 'family-reported', status: 'logged at home', date: nt.date, updated: nt.date,
        sources: [{ doc: null, sentence: nt.text, conf: 1, by: fam.carer + ' (' + fam.carerRole + ')' }], verified: true, scopes: ['care'] };
    });

    // symptoms the family logged at home become facts too (sourced to the note)
    fam.notes.concat(fs.notes || []).forEach((nt) => (nt.about || []).forEach((code) => {
      const e = I.LEXICON.find((x) => x.code === code && x.type === 'symptom'); if (!e) return;
      const id = 'symptom:' + code; const src = { doc: null, sentence: nt.text, conf: 1, by: fam.carer + ' (' + fam.carerRole + ')' };
      if (nodes[id]) { if (!nodes[id].sources.some((x) => x.sentence === nt.text)) nodes[id].sources.push(src); return; }
      nodes[id] = { id, type: 'symptom', label: e.label, code, plain: e.plain, status: 'reported at home', date: nt.date, updated: nt.date, sources: [src], verified: true, family: true, scopes: ['care', 'trial', 'peer'] };
    }));
    // deletions (right to erasure: fact and its edges go)
    (fs.deleted || []).forEach((id) => { delete nodes[id]; });

    // consent overrides
    Object.keys(fs.scopes || {}).forEach((id) => { if (nodes[id]) nodes[id].scopes = fs.scopes[id]; });

    Object.assign(nodes, clinicians);
    const live = edges.filter((e) => nodes[e.from] && nodes[e.to]);
    const uniq = {}; live.forEach((e) => { uniq[e.from + '>' + e.to] = e; });
    return { nodes, edges: Object.values(uniq), docs, docById, fam, fs };
  };

  I.list = (g, type) => Object.values(g.nodes).filter((n) => !type || n.type === type).sort((a, b) => a.date.localeCompare(b.date));
  I.diagnoses = (g) => I.list(g, 'diagnosis').filter((n) => n.status !== 'mentioned');
  I.isUndiagnosed = (g) => I.diagnoses(g).length === 0;
  I.conditionCodes = (g) => (I.isUndiagnosed(g) ? ['UNDIAGNOSED'] : I.diagnoses(g).map((n) => n.code));
  I.enrolled = (g) => I.list(g, 'trial').filter((n) => n.status === 'enrolled').map((n) => I.TRIALS.find((t) => t.id === n.code));

  /* ---------- Gap detection: rules over the graph ---------- */
  I.gaps = function (g) {
    const today = I.TODAY; const out = []; const appts = g.fam.appointments;
    I.list(g, 'referral').forEach((n) => {
      if (n.status === 'attended' || n.status === 'booked') return;
      const age = I.daysBetween(n.updated, today);
      const hasAppt = appts.some((a) => a.service === n.label);
      if (n.status === 'not booked') out.push({ level: 'high', id: n.id, title: n.label + ' referral not booked', detail: 'First requested ' + I.fmtDate(n.date) + '. The latest letter says it still has not been booked.', action: 'Ask the care lead to chase it' });
      else if (age > 42 && !hasAppt) out.push({ level: 'high', id: n.id, title: n.label + ' referral: no appointment yet', detail: 'Requested ' + age + ' days ago and no appointment is on file.', action: 'Ask the care lead to chase it' });
      else if (!hasAppt) out.push({ level: 'watch', id: n.id, title: n.label + ' referral: watching', detail: 'Requested ' + I.fmtDate(n.updated) + '. We will remind you if nothing is booked by ' + I.fmtDate(new Date(d(n.updated).getTime() + 42 * DAY).toISOString().slice(0, 10)) + '.', action: null });
    });
    I.list(g, 'test').forEach((n) => {
      if (!/awaiting|requested/.test(n.status)) return;
      const age = I.daysBetween(n.date, today);
      if (age > 84) out.push({ level: 'high', id: n.id, title: n.label + ': result not back', detail: (n.status === 'requested' ? 'Requested ' : 'Done ') + I.fmtDate(n.date) + ' (' + Math.round(age / 7) + ' weeks ago). No result on file.', action: 'Ask who will share the result' });
      else out.push({ level: 'watch', id: n.id, title: n.label + ': ' + n.status, detail: 'Noted ' + I.fmtDate(n.updated) + '. We will remind you if there is no result in 12 weeks.', action: null });
    });
    I.list(g, 'symptom').forEach((n) => {
      if (I.daysBetween(n.date, today) <= 30 && n.sources.length === 1) out.push({ level: 'new', id: n.id, title: 'New: ' + n.label, detail: 'First noted ' + I.fmtDate(n.date) + '. This will be included as an exception flag for the care lead.', action: null });
    });
    if (g.fs.paused) out.unshift({ level: 'high', id: 'trial:DEMO-0001', title: 'HALO-3A paused by sponsor', detail: 'Your Continuity Plan is active. Your care lead has been told.', action: 'Open plan B', href: '#watch' });
    const order = { high: 0, new: 1, watch: 2 };
    return out.sort((a, b) => order[a.level] - order[b.level]);
  };

  /* ---------- Plain-language summary for a letter ---------- */
  const PHRASE = {
    test: { requested: (n) => (/^[aeiou]|^(EEG|MRI)/i.test(n.plain) ? 'An ' : 'A ') + n.plain + ' has been asked for.', 'awaiting result': (n) => 'The ' + n.plain + ' result is not back yet.', 'result available': (n) => 'There is a result for the ' + n.plain + '.', 'result: normal': (n) => 'The ' + n.plain + ' was normal.', mentioned: (n) => 'The ' + n.plain + ' was mentioned.' },
    referral: { requested: (n, c) => c + ' has been referred to ' + n.plain + '.', 'not booked': (n) => 'The referral to ' + n.plain + ' still has not been booked.', booked: (n) => 'An appointment with ' + n.plain + ' has been booked.', attended: (n, c) => c + ' was seen by ' + n.plain + '.' },
    medicine: { started: (n) => 'New medicine: ' + n.plain + (n.dose ? ' (' + n.dose + ')' : '') + '.', taking: (n) => 'Still taking ' + n.plain + '.', stopped: (n) => n.plain + ' has been stopped.' },
    diagnosis: { confirmed: (n) => 'Diagnosis: ' + n.plain + '.', suspected: (n) => 'The doctor is considering ' + n.plain + '. This is not confirmed.', mentioned: (n) => n.plain + ' was mentioned.' },
    trial: { enrolled: (n, c) => c + ' is taking part in ' + n.plain + '.', discussed: (n) => n.plain + ' was discussed.', mentioned: (n, c) => c + ' continues in ' + n.plain + '.' }
  };
  I.summarise = function (doc, facts, fam, g) {
    const c = fam.child; const lines = [];
    lines.push(c + ' saw ' + doc.author + ' (' + doc.role.toLowerCase() + ') on ' + I.fmtDate(doc.date) + '.');
    const sym = facts.filter((f) => f.type === 'symptom');
    if (sym.length) lines.push('Things noticed: ' + sym.map((f) => f.plain + (f.status === 'possible' ? ' (being looked into)' : '')).join('; ') + '.');
    ['diagnosis', 'test', 'medicine', 'referral', 'trial'].forEach((t) => facts.filter((f) => f.type === t).forEach((f) => { const p = PHRASE[t] && PHRASE[t][f.status]; if (p) lines.push(p(f, c)); }));
    const q = [];
    facts.forEach((f) => {
      if (f.type === 'test' && /requested|awaiting/.test(f.status)) q.push('When will we get the ' + f.plain + ' result, and who will tell us?');
      if (f.type === 'symptom' && f.status === 'possible') q.push('What should we do if this happens again? When should we get urgent help?');
      if (f.type === 'referral' && /requested|not booked/.test(f.status)) q.push('How long is the wait for ' + f.plain + '? Who do we call if we hear nothing?');
      if (f.type === 'medicine' && f.status === 'started') q.push('How long should ' + c + ' take ' + f.plain.split(' (')[0] + ', and what side effects should we look out for?');
    });
    if (sym.some((f) => f.code === 'HP:0001288')) q.push('Is there anything we should change at home or school to prevent falls?');
    const keys = facts.map((f) => f.key);
    const flags = g ? I.gaps(g).filter((x) => keys.includes(x.id) && x.level !== 'watch') : [];
    return { lines, questions: Array.from(new Set(q)).slice(0, 6), flags };
  };

  /* ---------- Public + community graph lookups ---------- */
  I.communityFor = function (g, code) {
    const conds = I.conditionCodes(g);
    return I.COMMUNITY.filter((c) => conds.includes(c.cond) && (!code || c.codes.includes(code)) && c.codes.every((x) => g.nodes['symptom:' + x]));
  };
  I.matchTrials = function (g) {
    const conds = I.conditionCodes(g); const age = g.fam.age; const genes = g.fam.genes || [];
    const enrolledIds = I.enrolled(g).map((t) => t.id);
    const res = { enrolled: [], possible: [], other: [] };
    I.TRIALS.forEach((t) => {
      const condMatch = t.conditions.some((c) => conds.includes(c)) || (t.undiagnosed && conds.includes('UNDIAGNOSED'));
      const reasons = [];
      if (condMatch) reasons.push(t.undiagnosed ? 'For children without a diagnosis' : 'Same condition');
      if (age >= t.ageMin && age <= t.ageMax) reasons.push('Age range ' + t.ageMin + '–' + t.ageMax);
      if (t.genes && t.genes.some((x) => genes.includes(x))) reasons.push('Gene: ' + t.genes.join(', '));
      const item = Object.assign({}, t, { reasons, status: g.fs.paused && t.id === 'DEMO-0001' ? 'Suspended' : t.status });
      if (enrolledIds.includes(t.id)) res.enrolled.push(item);
      else if (condMatch && age >= t.ageMin && age <= t.ageMax && /Recruiting/.test(t.status)) res.possible.push(item);
      else res.other.push(item);
    });
    return res;
  };

  /* ---------- Full knowledge graph: personal + sources + public + community ----------
     Typed nodes, directed typed relations. Graphs join on shared codes (ORPHA, HPO, trial IDs). */
  I.REL_FROM_PATIENT = { symptom: 'HAS_SYMPTOM', diagnosis: 'HAS_DIAGNOSIS', test: 'HAD_TEST', referral: 'REFERRED_TO', medicine: 'TAKES', trial: 'ENROLLED_IN', note: 'LOGGED' };
  I.knowledgeGraph = function (g) {
    const N = {}; const E = []; const fam = g.fam;
    const add = (n) => (N[n.id] = N[n.id] || n);
    const link = (s, t, rel, layer) => { if (N[s] && N[t] && s !== t && !E.some((e) => e.s === s && e.t === t && e.rel === rel)) E.push({ s, t, rel, layer: layer || 'personal' }); };
    const facts = Object.values(g.nodes).filter((n) => n.type !== 'clinician');
    add({ id: 'patient', type: 'patient', layer: 'personal', label: fam.child + ' ' + fam.surname, short: fam.child });
    facts.forEach((n) => add({ id: n.id, type: n.type, layer: 'personal', label: n.label, code: n.code, status: n.status, date: n.date, ref: n }));
    fam.appointments.forEach((a, i) => add({ id: 'appt:' + i, type: 'appointment', layer: 'personal', label: a.label, date: a.date, where: a.where, service: a.service }));
    g.docs.forEach((d) => add({ id: 'doc:' + d.id, type: 'document', layer: 'source', label: d.title.replace(' (new)', ''), date: d.date, doc: d }));
    Object.values(g.nodes).filter((n) => n.type === 'clinician').forEach((c) => {
      add({ id: c.id, type: 'clinician', layer: 'source', label: c.label, role: c.plain, org: c.code });
      add({ id: 'org:' + c.code, type: 'organisation', layer: 'source', label: c.code.replace(' (fictional)', '') });
      link(c.id, 'org:' + c.code, 'WORKS_AT', 'source');
    });
    g.docs.forEach((d) => link('doc:' + d.id, 'clinician:' + d.author, 'WRITTEN_BY', 'source'));
    facts.forEach((n) => {
      link('patient', n.id, I.REL_FROM_PATIENT[n.type]);
      n.sources.forEach((s) => { if (s.doc) link(n.id, 'doc:' + s.doc, 'MENTIONED_IN', 'source'); });
    });
    const byCode = {}; facts.forEach((n) => { byCode[n.code] = n; });
    facts.forEach((n) => (n.about || []).forEach((code) => {
      const t = byCode[code]; if (!t) return;
      const rel = n.type === 'medicine' ? 'TREATS' : n.type === 'test' ? (t.type === 'diagnosis' ? 'CONFIRMS' : 'INVESTIGATES') : n.type === 'referral' ? 'FOR' : n.type === 'note' ? 'ABOUT' : 'RELATES_TO';
      link(n.id, t.id, rel);
    }));
    fam.appointments.forEach((a, i) => {
      const r = facts.find((n) => (n.type === 'referral' && n.label === a.service) || (n.type === 'trial' && n.label.indexOf(a.service) === 0));
      link(r ? r.id : 'patient', 'appt:' + i, r ? 'BOOKED_AS' : 'HAS_APPOINTMENT');
    });
    I.enrolled(g).forEach((t) => {
      const tid = 'trial:' + t.id;
      if (t.hasPlan && I.CONTINUITY[t.id]) { add({ id: 'plan:' + t.id, type: 'plan', layer: 'personal', label: 'Continuity Plan', trial: t, plan: I.CONTINUITY[t.id] }); link(tid, 'plan:' + t.id, 'HAS_PLAN'); }
      add({ id: 'sponsor:' + t.id, type: 'sponsor', layer: 'public', label: t.sponsor.replace(' (fictional)', ''), trial: t });
      link(tid, 'sponsor:' + t.id, 'SPONSORED_BY', 'public');
    });
    I.conditionCodes(g).forEach((code) => {
      const c = I.CONDITIONS.find((x) => x.code === code); if (!c) return;
      const cid = 'cond:' + code;
      add({ id: cid, type: 'condition', layer: 'public', label: c.name, code, cond: c });
      const dx = facts.find((n) => n.type === 'diagnosis' && n.code === code);
      if (dx) link(dx.id, cid, 'SAME_AS', 'public'); else link('patient', cid, 'ON_PATHWAY', 'public');
      c.charities.forEach((k) => { add({ id: 'charity:' + k, type: 'charity', layer: 'public', label: I.CHARITIES[k].name, note: I.CHARITIES[k].note }); link(cid, 'charity:' + k, 'SUPPORTED_BY', 'public'); });
      c.centres.forEach((k) => { add({ id: 'centre:' + k, type: 'centre', layer: 'public', label: I.CENTRES[k].name.replace(' (fictional)', ''), note: I.CENTRES[k].services }); link(cid, 'centre:' + k, 'TREATED_AT', 'public'); });
    });
    I.matchTrials(g).possible.forEach((t) => {
      add({ id: 'ptrial:' + t.id, type: 'ptrial', layer: 'public', label: t.short, trial: t });
      link('cond:' + (t.undiagnosed ? 'UNDIAGNOSED' : t.conditions[0]), 'ptrial:' + t.id, 'STUDIED_IN', 'public');
    });
    Object.values(N).filter((n) => n.type === 'organisation').forEach((o) => { const c = Object.values(N).find((x) => x.type === 'centre' && x.label === o.label); if (c) link(o.id, c.id, 'SAME_AS', 'public'); });
    const conds = I.conditionCodes(g);
    I.COMMUNITY.filter((c) => conds.includes(c.cond)).forEach((c) => {
      const targets = c.codes.map((x) => 'symptom:' + x);
      if (!targets.every((id) => N[id])) return;
      add({ id: 'comm:' + c.id, type: 'community', layer: 'community', label: c.n >= I.K_MIN ? c.n + ' families' : 'Fewer than ' + I.K_MIN, locked: c.n < I.K_MIN, comm: c });
      targets.forEach((t) => link(t, 'comm:' + c.id, 'SHARED_BY', 'community'));
    });
    return { nodes: Object.values(N), edges: E };
  };

  /* ---------- Trial-Ready Pack (GA4GH Phenopacket-shaped, illustrative) ---------- */
  I.buildPack = function (g, sections, trial) {
    const has = (s) => sections.includes(s);
    const pick = (t) => I.list(g, t).filter((n) => n.scopes.includes('trial'));
    return {
      id: 'ithacare-pack-' + g.fam.id + '-' + Date.now().toString(36),
      subject: { id: 'pseudonym-' + (hash(g.fam.id) % 100000), timeAtLastEncounter: { age: { iso8601duration: 'P' + g.fam.age + 'Y' } } },
      phenotypicFeatures: has('symptom') ? pick('symptom').map((n) => ({ type: { id: n.code, label: n.label }, onset: { timestamp: n.date }, evidence: n.sources.map((s) => ({ reference: s.doc || 'family-note' })) })) : [],
      diseases: has('diagnosis') ? pick('diagnosis').map((n) => ({ term: { id: n.code, label: n.label } })) : [],
      measurements: has('test') ? pick('test').map((n) => ({ assay: { label: n.label }, status: n.status, date: n.updated })) : [],
      medicalActions: has('medicine') ? pick('medicine').map((n) => ({ treatment: { agent: { label: n.label } }, dose: n.dose, status: n.status })) : [],
      interpretations: has('genetics') && g.fam.genes.length ? [{ genes: g.fam.genes }] : [],
      metaData: { created: new Date().toISOString(), createdBy: 'Ithacare demo (illustrative data)', recipient: trial ? trial.short + ' study team' : 'unspecified', phenopacketSchemaVersion: '2.0', resources: [{ id: 'hp', name: 'Human Phenotype Ontology' }, { id: 'ordo', name: 'Orphanet Rare Disease Ontology' }] }
    };
  };
})(window.ITHA);
