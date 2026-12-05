/* The three Ithacare graphs, built from the same building blocks (HPO, ORPHA, trial IDs).
   personal: one person at the centre, seven areas around them; time, sources and consent on every fact.
   public:   no centre; a reference library in six areas, the same for everyone.
   community: cohorts and patterns only (k >= 10), never individual people. */
(function (I) {
  const md = (s) => (s ? I.fmtDate(s, { month: 'long', year: 'numeric' }) : '');
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);

  I.GRAPH_GROUPS = {
    personal: [
      ['body', 'Body', 'Symptoms and observations'],
      ['tests', 'Tests and results', 'What was done and what it showed'],
      ['dx', 'Diagnoses', 'Confirmed, suspected and ruled out'],
      ['treat', 'Treatments', 'Medicines, therapies, equipment'],
      ['care', 'Care', 'Referrals, appointments, clinicians, services'],
      ['trials', 'Trials', 'Considered, joined or ended, with Continuity Plans'],
      ['life', 'Daily life', 'School, sleep, carers, worries and priorities'],
      ['sources', 'Sources', 'Letters and notes each fact came from']
    ],
    public: [
      ['cond', 'Conditions', 'Conditions, subtypes and genes'],
      ['sym', 'Symptoms', 'Broad to specific, linked to conditions'],
      ['test', 'Tests', 'What each test confirms or investigates'],
      ['path', 'Care pathways', 'Typical routes through services'],
      ['svc', 'Services and support', 'Centres, networks, charities'],
      ['res', 'Research', 'Trials, sponsors and sites']
    ],
    community: [
      ['cohort', 'Cohorts', 'Groups of 10 or more families'],
      ['pattern', 'Shared building blocks', 'Symptoms and conditions the cohort is defined by'],
      ['journey', 'Journeys', 'Typical routes and waits'],
      ['helped', 'What helped', 'Reported by families, not clinically verified'],
      ['trialx', 'Trial experiences', 'What taking part was like'],
      ['mentor', 'Mentor pool', 'Families open to a chat (double opt-in)']
    ]
  };

  function make() {
    const nodes = {}; const links = [];
    const add = (n) => (nodes[n.id] = nodes[n.id] || n);
    const link = (s, t, rel) => { if (nodes[s] && nodes[t] && s !== t && !links.some((l) => l.source === s && l.target === t)) links.push({ source: s, target: t, rel }); };
    return { nodes, links, add, link, out: () => ({ nodes: Object.values(nodes), links }) };
  }

  /* ---------- personal ---------- */
  const AREA_OF = { symptom: 'body', test: 'tests', diagnosis: 'dx', medicine: 'treat', referral: 'care', trial: 'trials', note: 'life' };
  function personal(g) {
    const G = make(); const fam = g.fam; const facts = Object.values(g.nodes).filter((n) => n.type !== 'clinician');
    G.add({ id: 'p', label: fam.child, group: 'centre', kind: 'Person', centre: true, words: `${fam.child} is at the centre. Everything on this map connects back to ${fam.child}.` });
    I.GRAPH_GROUPS.personal.slice(0, 7).forEach(([k, label, sub]) => { G.add({ id: 'area:' + k, label, group: k, kind: 'Area', hub: true, words: sub + '.' }); G.link('p', 'area:' + k, 'HAS'); });

    facts.forEach((n) => {
      const first = n.sources[0]; const doc = first && first.doc ? g.docById[first.doc] : null;
      G.add({ id: n.id, label: n.label, group: AREA_OF[n.type], kind: I.TYPES[n.type].label, code: n.code, status: n.status, date: n.date, updated: n.updated,
        scopes: n.scopes, type: n.type, fact: true, src: n.sources.map((s) => s.doc).filter(Boolean), by: doc ? doc.author : first && first.by, docDate: doc ? doc.date : n.date,
        notified: (g.fs.notified || {})[n.id] || null, pending: !(g.fs.notified || {})[n.id] && I.isNewToCare(n, g) });
      G.link('area:' + AREA_OF[n.type], n.id, 'INCLUDES');
    });
    // clinicians and where they work (care)
    Object.values(g.nodes).filter((n) => n.type === 'clinician').forEach((c) => {
      G.add({ id: c.id, label: c.label, group: 'care', kind: 'Clinician', sub: c.plain, date: c.date, type: 'clinician' });
      const org = 'org:' + c.code; G.add({ id: org, label: c.code.replace(' (fictional)', ''), group: 'care', kind: 'Hospital or service' });
      G.link('area:care', c.id, 'INCLUDES'); G.link(c.id, org, 'WORKS_AT');
    });
    fam.appointments.forEach((a, i) => {
      const id = 'appt:' + i; G.add({ id, label: a.label, group: 'care', kind: 'Appointment', date: a.date, status: a.date >= I.TODAY ? 'booked' : 'attended', sub: a.where });
      const r = facts.find((n) => (n.type === 'referral' && n.label === a.service) || (n.type === 'trial' && n.label.indexOf(a.service) === 0));
      if (r) G.link(r.id, id, 'BOOKED_AS'); else G.link('area:care', id, 'INCLUDES');
    });
    // cross links between areas, from the codes each fact is about
    const byCode = {}; facts.forEach((n) => { byCode[n.code] = n; });
    facts.forEach((n) => (n.about || []).forEach((code) => {
      const t = byCode[code]; if (!t) return;
      const rel = n.type === 'medicine' ? 'TREATS' : n.type === 'test' ? (t.type === 'diagnosis' ? 'CONFIRMED' : 'INVESTIGATED') : n.type === 'referral' ? 'PROMPTED_BY' : n.type === 'note' ? 'ABOUT' : 'RELATES_TO';
      G.link(n.id, t.id, rel);
    }));
    I.enrolled(g).forEach((t) => {
      if (t.hasPlan && I.CONTINUITY[t.id]) { G.add({ id: 'plan:' + t.id, label: 'Continuity Plan', group: 'trials', kind: 'Continuity Plan', sub: I.CONTINUITY[t.id].contact.name + ', ' + I.CONTINUITY[t.id].contact.role }); G.link('trial:' + t.id, 'plan:' + t.id, 'HAS_PLAN'); }
    });
    // daily life: priorities, communication, the people around the child
    fam.priorities.forEach((p, i) => { G.add({ id: 'prio:' + i, label: p, group: 'life', kind: 'Family priority', everyone: true }); G.link('area:life', 'prio:' + i, 'INCLUDES'); });
    G.add({ id: 'commneeds', label: 'Communication needs', group: 'life', kind: 'Daily life', sub: fam.communication, everyone: true }); G.link('area:life', 'commneeds', 'INCLUDES');
    const clinNames = Object.values(g.nodes).filter((n) => n.type === 'clinician').map((n) => n.label);
    fam.circle.forEach((m) => {
      if (clinNames.includes(m.name)) return;
      const life = /school|nursery|carer|senco|key worker/i.test(m.role);
      const id = 'person:' + m.id; G.add({ id, label: m.name, group: life ? 'life' : 'care', kind: life ? 'Person in daily life' : 'Clinician', sub: m.role, member: m.id });
      G.link(life ? 'area:life' : 'area:care', id, 'INCLUDES');
    });
    // sources: letters and home notes as nodes (shown on demand)
    g.docs.forEach((d) => { G.add({ id: 'doc:' + d.id, label: d.title.replace(' (new)', '').replace(/ clinic letter$| letter$/, ' letter'), group: 'sources', kind: 'Letter', date: d.date, sub: d.author + ', ' + I.fmtDate(d.date), doc: d.id, source: true }); });
    facts.forEach((n) => n.sources.forEach((s) => { if (s.doc) G.link(n.id, 'doc:' + s.doc, 'FROM'); }));
    return G.out();
  }

  /* ---------- public ---------- */
  function publicGraph() {
    const G = make(); const up = I.PUBLIC_UPDATED;
    const lex = (code) => I.LEXICON.find((e) => e.code === code);
    I.CONDITIONS.forEach((c) => G.add({ id: 'cond:' + c.code, label: c.name, group: 'cond', kind: 'Condition', code: c.code, sub: c.overview, source: c.source, updated: up }));
    Object.entries(I.SUBTYPES).forEach(([code, st]) => {
      if (st.family) {
        const fid = 'condfam:' + code; G.add({ id: fid, label: st.family, group: 'cond', kind: 'Condition family', source: 'Orphanet (illustrative)', updated: up });
        st.types.forEach(([t, gene]) => {
          const id = t === 'A' ? 'cond:' + code : 'sub:' + code + t;
          G.add({ id, label: 'Sanfilippo type ' + t, group: 'cond', kind: 'Subtype', source: 'Orphanet (illustrative)', updated: up });
          G.link(id, fid, 'SUBTYPE_OF'); G.add({ id: 'gene:' + gene, label: gene + ' gene', group: 'cond', kind: 'Gene', source: 'HGNC (illustrative)', updated: up }); G.link(id, 'gene:' + gene, 'CAUSED_BY');
        });
      } else st.genes.forEach((gene) => { G.add({ id: 'gene:' + gene, label: gene + ' gene', group: 'cond', kind: 'Gene', source: 'HGNC (illustrative)', updated: up }); G.link('cond:' + code, 'gene:' + gene, 'CAUSED_BY'); });
    });
    I.SYMPTOM_TREE.forEach((b) => {
      const bid = 'symgrp:' + b.id; G.add({ id: bid, label: b.id, group: 'sym', kind: 'Symptom family', source: 'HPO (illustrative)', updated: up });
      b.kids.forEach((code) => { const e = lex(code); if (!e) return; G.add({ id: 'sym:' + code, label: e.label, group: 'sym', kind: 'Symptom', code, sub: (I.SYMPTOM_INFO[code] || {}).text || e.plain, source: I.SYMPTOM_SOURCE, updated: up }); G.link('sym:' + code, bid, 'IS_A'); });
    });
    Object.entries(I.FEATURES).forEach(([cond, codes]) => codes.forEach((code) => G.link('sym:' + code, 'cond:' + cond, 'FEATURE_OF')));
    I.LEXICON.filter((e) => e.type === 'test').forEach((e) => {
      const id = 'test:' + e.label; G.add({ id, label: e.label, group: 'test', kind: 'Test', sub: 'Looks for: ' + e.plain, source: 'NHS (illustrative)', updated: up });
      (e.about || []).forEach((code) => { if (code.startsWith('ORPHA')) G.link(id, 'cond:' + code, 'CAN_CONFIRM'); else G.link(id, 'sym:' + code, 'INVESTIGATES'); });
    });
    I.PATHWAY.forEach((s) => G.add({ id: 'path:' + s.id, label: s.label, group: 'path', kind: 'Pathway step', source: 'NHS England (illustrative)', updated: up }));
    I.PATHWAY.forEach((s) => s.next.forEach((n) => G.link('path:' + s.id, 'path:' + n, 'THEN')));
    Object.entries(I.CONDITION_STEP).forEach(([c, s]) => G.link('cond:' + c, 'path:' + s, 'CARED_VIA'));
    I.CONDITIONS.forEach((c) => {
      c.charities.forEach((k) => { G.add({ id: 'charity:' + k, label: I.CHARITIES[k].name, group: 'svc', kind: 'Charity', sub: I.CHARITIES[k].note, source: 'Charity Commission (illustrative)', updated: up }); G.link('cond:' + c.code, 'charity:' + k, 'SUPPORTED_BY'); });
      c.centres.forEach((k) => { G.add({ id: 'centre:' + k, label: I.CENTRES[k].name.replace(' (fictional)', ''), group: 'svc', kind: 'Specialist centre', sub: I.CENTRES[k].services, source: 'NHS service directory (illustrative)', updated: up }); G.link('cond:' + c.code, 'centre:' + k, 'TREATED_AT'); });
    });
    I.NETWORKS.forEach((nw) => { G.add({ id: 'net:' + nw.id, label: nw.name.replace(' (illustrative)', ''), group: 'svc', kind: 'NHS network', source: 'NHS England (illustrative)', updated: up }); nw.covers.forEach((c) => G.link('net:' + nw.id, 'cond:' + c, 'COVERS')); });
    I.TRIALS.forEach((t) => {
      const id = 'trial:' + t.id; G.add({ id, label: t.short, group: 'res', kind: 'Trial', code: t.id, status: t.status, sub: `${t.title}. ${t.phase}. Ages ${t.ageMin} to ${t.ageMax}.`, source: 'Trial registry (fictional entry)', updated: up, plan: !!t.hasPlan });
      (t.undiagnosed ? ['UNDIAGNOSED'] : t.conditions).forEach((c) => G.link(id, 'cond:' + c, 'STUDIES'));
      const sp = 'sponsor:' + t.sponsor; G.add({ id: sp, label: t.sponsor.replace(' (fictional)', ''), group: 'res', kind: 'Sponsor', source: 'Trial registry (fictional entry)', updated: up }); G.link(id, sp, 'SPONSORED_BY');
      const ck = Object.keys(I.CENTRES).find((k) => I.CENTRES[k].name.indexOf(t.site) === 0); if (ck) G.link(id, 'centre:' + ck, 'RUNS_AT');
    });
    return G.out();
  }

  /* ---------- community ---------- */
  function community() {
    const G = make(); const lex = (code) => I.LEXICON.find((e) => e.code === code);
    const hidden = [];
    I.COMMUNITY.forEach((c) => {
      if (c.n < I.K_MIN) { hidden.push(c); return; }
      const f = I.COHORT_FACETS[c.id] || {}; const cond = I.CONDITIONS.find((x) => x.code === c.cond);
      const id = 'cohort:' + c.id;
      const short = c.codes.map((code) => (lex(code) || {}).label).join(' + ');
      G.add({ id, label: `${c.n} families · ${lc(short)}`, group: 'cohort', kind: 'Cohort', n: c.n, sub: `${cond ? cond.name : ''}, ages ${c.ageBand}`, condName: cond ? cond.name : c.cond, band: c.ageBand, short, cond: c.cond, codes: c.codes, cohort: c.id });
      G.add({ id: 'cond:' + c.cond, label: cond ? cond.name : c.cond, group: 'pattern', kind: 'Condition', code: c.cond }); G.link(id, 'cond:' + c.cond, 'IN_GROUP');
      c.codes.forEach((code) => { G.add({ id: 'sym:' + code, label: (lex(code) || {}).label || code, group: 'pattern', kind: 'Symptom', code }); G.link(id, 'sym:' + code, 'DEFINED_BY'); });
      if (f.journey) { G.add({ id: id + ':j', label: f.journey, group: 'journey', kind: 'Journey' }); G.link(id, id + ':j', 'TYPICAL_JOURNEY'); }
      (f.helped || []).concat(c.points.slice(0, 1)).forEach((h, i) => { G.add({ id: id + ':h' + i, label: h, group: 'helped', kind: 'What helped', verified: false }); G.link(id, id + ':h' + i, 'FAMILIES_SAY'); });
      if (f.trials) { G.add({ id: id + ':t', label: f.trials, group: 'trialx', kind: 'Trial experience', verified: false }); G.link(id, id + ':t', 'TRIAL_EXPERIENCE'); }
      if (f.mentors) { G.add({ id: id + ':m', label: f.mentors + ' parents open to a chat', group: 'mentor', kind: 'Mentor pool', n: f.mentors }); G.link(id, id + ':m', 'MENTOR_POOL'); }
    });
    const out = G.out(); out.hidden = hidden; return out;
  }

  /* ---------- a sentence for any node, in plain words ---------- */
  I.graphWords = function (which, n, graph, g) {
    if (n.words) return n.words;
    const fam = g.fam; const nb = (rel, dir) => graph.links.filter((l) => l.rel === rel && (dir === 'in' ? l.target === n.id : l.source === n.id)).map((l) => graph.byId[dir === 'in' ? l.source : l.target]).filter(Boolean);
    if (which === 'personal' && n.fact) {
      const who = n.by ? `, first noted by ${n.by}` : ''; const when = n.docDate ? ` in ${md(n.docDate)}` : '';
      let s = { symptom: `${fam.child} has ${lc(n.label)}${who}${when}.`, diagnosis: `${fam.child}'s diagnosis: ${n.label} (${n.status})${when}.`, test: `${fam.child} had a ${lc(n.label)}${when}. Status: ${n.status}.`,
        medicine: `${fam.child} takes ${n.label}${when ? ', started' + when : ''}.`, referral: `${fam.child} was referred to ${lc(n.label)}${who}${when}. Status: ${n.status}.`, trial: `${fam.child} is in the ${n.label} (${n.status}).`, note: `Logged at home${when}: "${n.label}"` }[n.type] || n.label;
      const led = nb('PROMPTED_BY', 'in'); if (led.length) s += ` This led to ${led.map((r) => `a referral to ${lc(r.label)} (${r.status})`).join(' and ')}.`;
      const tr = nb('TREATS', 'in'); if (tr.length) s += ` Treated with ${tr.map((r) => r.label).join(', ')}.`;
      const inv = nb('INVESTIGATED', 'in'); if (inv.length) s += ` Looked into with ${inv.map((r) => lc(r.label)).join(', ')}.`;
      const scopes = (n.scopes || []).map((k) => I.SCOPES[k]);
      s += scopes.length ? ` Shared with: ${scopes.join(', ').toLowerCase()}.` : ' Private to the family.';
      return s;
    }
    if (which === 'public' && n.kind === 'Symptom') { const c = nb('FEATURE_OF'); return `${n.label} is a feature of ${c.length ? c.map((x) => x.label).join(', ') : 'several conditions'}. ${n.sub || ''}`; }
    if (which === 'public' && n.kind === 'Condition') {
      const tests = nb('CAN_CONFIRM', 'in').map((x) => lc(x.label)); const ch = nb('SUPPORTED_BY').map((x) => x.label); const tr = nb('STUDIES', 'in').map((x) => `${x.label} (${lc(x.status)})`); const ce = nb('TREATED_AT').map((x) => x.label);
      return `${n.label}${tests.length ? ' is confirmed with ' + tests.join(', ') : ''}${ce.length ? ', cared for at centres such as ' + ce.join(', ') : ''}${ch.length ? ', supported by ' + ch.join(', ') : ''}${tr.length ? ', and studied in ' + tr.join(', ') : ''}.`;
    }
    if (which === 'community' && n.kind === 'Cohort') {
      const f = I.COHORT_FACETS[n.cohort] || {};
      return `${n.n} families (${n.condName}, ages ${n.band}) noticed ${lc(n.short)}. ${f.journey ? f.journey + '. ' : ''}${f.helped && f.helped[0] ? 'Families say: ' + lc(f.helped[0]) + '. ' : ''}${f.mentors ? f.mentors + ' parents in this group are open to a chat.' : ''}`;
    }
    return n.sub || '';
  };

  // new to the care coordinator: family-logged, or from a letter the family added themselves
  I.isNewToCare = function (n, g) {
    if (n.family) return true;
    if (n.type === 'note') return +n.id.split(':')[1] >= g.fam.notes.length;
    return n.sources.every((s) => s.doc && !g.fam.docs.some((d) => d.id === s.doc));
  };
  I.pendingForCare = function (g) { return Object.values(g.nodes).filter((n) => n.type !== 'clinician' && !(g.fs.notified || {})[n.id] && I.isNewToCare(n, g)); };

  I.threeGraphs = function (g) {
    const out = { personal: personal(g), public: publicGraph(), community: community() };
    Object.values(out).forEach((G) => { G.byId = {}; G.nodes.forEach((n) => { G.byId[n.id] = n; }); });
    // mark what in the shared graphs belongs to this family's story
    const mine = new Set(); Object.values(g.nodes).forEach((n) => { if (n.type === 'symptom') mine.add('sym:' + n.code); if (n.type === 'diagnosis') mine.add('cond:' + n.code); if (n.type === 'trial') mine.add('trial:' + n.code); });
    I.conditionCodes(g).forEach((c) => mine.add('cond:' + c));
    [out.public, out.community].forEach((G) => G.nodes.forEach((n) => { if (mine.has(n.id)) n.mine = true; }));
    out.community.nodes.filter((n) => n.kind === 'Cohort').forEach((n) => { if (I.conditionCodes(g).includes(n.cond) && n.codes.every((c) => g.nodes['symptom:' + c])) n.mine = true; });
    return out;
  };
})(window.ITHA);
