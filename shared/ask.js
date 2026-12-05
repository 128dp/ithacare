/* Ithacare · AI helpers that stay grounded.
   matchLog: turns a family's own words into standard symptom codes (lay phrases + the letter extractor).
   answer:   retrieval over the indexed knowledge graphs. Every line it returns comes from a node and carries
             that node's source; if nothing in the graphs matches, it says so instead of guessing.
   Demo: rules and retrieval in the browser. Pilot: an LLM phrases the answer, constrained to the same retrieved facts. */
(function (I) {
  const LAY = [
    ['HP:0002360', /\b(woke|waking|wakes|wake up|couldn'?t (get to )?sleep|can'?t sleep|not sleeping|awake (all|most of) the night|bad night|settl(e|ing) at night)\b/i],
    ['HP:0001250', /\b(star(ing|ed) (spell|episode|off)|zon(ed|es|ing) out|went blank|blank (spell|episode)|fit|jerk(ing|ed)?|shaking (episode|spell))\b/i],
    ['HP:0001288', /\b(unsteady|wobbl(y|ing)|fell|falls|falling|trip(ping|ped)|stairs|balance)\b/i],
    ['HP:0002019', /\b(constipat\w*|no poo|hasn'?t (pooed|been to the toilet)|hard (poo|stools?)|tummy ache)\b/i],
    ['HP:0000752', /\b(can'?t sit still|hyper\w*|non-?stop|running around|so much energy)\b/i],
    ['HP:0002376', /\b(lost (a |some |her |his )?(words?|skills?|signs?)|stopped (saying|signing|using)|fewer words|forgot how to)\b/i],
    ['HP:0011968', /\b(feeding|chok(e|ing|ed)|cough(ing|ed)? (at|during) (meals|feeds|eating)|won'?t eat|refus(es|ing) food)\b/i],
    ['HP:0000365', /\b(not hearing|didn'?t hear|can'?t hear|hearing aids?)\b/i],
    ['HP:0000403', /\b(ear infections?|ear pain|ear ache|earache)\b/i],
    ['HP:0001824', /\b(losing weight|lost weight|weight (is )?down)\b/i],
    ['HP:0000486', /\b(squint|eyes? (turn|turning|crossing))\b/i],
    ['HP:0001252', /\b(floppy|low tone)\b/i]
  ];
  I.matchLog = function (text) {
    const codes = new Set();
    LAY.forEach(([code, re]) => { if (re.test(text)) codes.add(code); });
    I.extract(text, { id: 'log', date: I.TODAY, text }).filter((f) => f.type === 'symptom').forEach((f) => codes.add(f.code));
    return [...codes].map((code) => I.LEXICON.find((e) => e.code === code)).filter(Boolean);
  };

  /* ---------- new research matched to the graph ---------- */
  I.researchFor = function (g) {
    const f = g.fam; const conds = I.conditionCodes(g); const out = [];
    const nodeFor = (type, key) => g.nodes[type + ':' + key];
    I.RESEARCH.forEach((a) => {
      const rel = []; const add = (n, text) => { if (n && !rel.some((r) => r.id === n.id)) rel.push({ id: n.id, text, cite: srcOf('personal', { fact: true, src: n.sources.map((s) => s.doc).filter(Boolean) }, g) }); };
      (a.codes || []).forEach((c) => { const n = nodeFor('symptom', c); if (n) add(n, `${f.child}'s map has ${n.label.toLowerCase()} (${n.status}, first noted ${fmt(n.date)}).`); });
      (a.meds || []).forEach((m) => { const n = nodeFor('medicine', m); if (n) add(n, `${m} is on ${f.child}'s map: ${n.status} ${fmt(n.date)}.`); });
      (a.trials || []).forEach((t) => {
        const n = nodeFor('trial', t); const tr = I.TRIALS.find((x) => x.id === t);
        if (n) add(n, `${f.child} is taking part in ${tr.short}. This paper reports on the same therapy.`);
        else if (tr && I.matchTrials(g).possible.some((x) => x.id === t)) rel.push({ id: null, text: `${tr.short} is recruiting and already shows on ${f.child}'s Trials page as one to ask about.`, cite: 'Trial registry (fictional entry)' });
      });
      (a.tests || []).forEach((t) => { const n = nodeFor('test', t); if (n) add(n, `${f.child}'s ${/^[A-Z]{2,}/.test(t) ? t : t.toLowerCase()}: ${n.status}.`); });
      (a.refs || []).forEach((r) => { const n = nodeFor('referral', r); if (n) add(n, `${r} referral: ${n.status}, since ${fmt(n.date)}.`); });
      const cond = a.conds.some((c) => conds.includes(c));
      if (!cond || !rel.length) return; // same condition and at least one fact in this child's graph, or it isn't shown
      const dx = I.diagnoses(g)[0];
      out.push({ a, rel, on: (dx ? [dx.label.replace(/ \(.*\)/, '')] : ['No diagnosis yet']).concat(rel.filter((r) => r.id).map((r) => g.nodes[r.id].label)), fresh: (new Date(I.TODAY) - new Date(a.date)) / 864e5 <= 30 });
    });
    return out.sort((x, y) => y.a.date.localeCompare(x.a.date));
  };

  /* ---------- grounded answers ---------- */
  const STOP = new Set('what which who whom is are was were the a an of for to in on with does do did has have had how can could my me we our about tell any there this that when where why will be it its and or should would from than then them they their her his she he you your get got been any some much many more most need know'.split(' '));
  const SYN = { sleep: ['sleep', 'melatonin', 'bedtime'], sleeping: ['sleep'], seizure: ['seizure', 'eeg'], seizures: ['seizure', 'eeg'], fits: ['seizure'], walking: ['gait', 'physiotherapy', 'unsteady'], hearing: ['hearing', 'audiology'], genome: ['genome', 'genetic', 'sequencing'], genetic: ['genetic', 'genome', 'gene'], feeding: ['feeding', 'dietitian'], school: ['school', 'communication'], poo: ['constipation', 'macrogol'], constipation: ['constipation', 'macrogol'] };
  const words = (q) => (q.toLowerCase().match(/[a-z0-9]+/g) || []).filter((t) => t.length > 2 && !STOP.has(t));
  const fmt = (d) => I.fmtDate(d);

  function srcOf(which, n, g) {
    if (which === 'personal') {
      if (n.fact) { const docs = (n.src || []).map((id) => g.docById[id]).filter(Boolean); return docs.length ? docs.map((d) => `${d.title.replace(' (new)', '')}, ${fmt(d.date)}`)[0] : `Logged at home by ${g.fam.carer}`; }
      return `${g.fam.child}'s map`;
    }
    if (which === 'public') return `${n.source || 'Trusted library'}${n.updated ? ', updated ' + fmt(n.updated) : ''}`;
    return I.COMMUNITY_LABEL;
  }

  I.answer = function (q, g, GS) {
    const f = g.fam; const ql = q.toLowerCase(); const out = { lines: [], found: true };
    const line = (text, cite, link) => out.lines.push({ text, cite, link });
    // care coordinator / who to call
    if (/coordinator|care lead|who (do|should|can) (i|we) (call|ring|contact|ask)|nurse|contact/.test(ql)) {
      const c = I.COORDINATORS.find((x) => x.name === f.careLead);
      line(`${f.child}'s care coordinator is ${f.careLead}${c ? `, ${c.role} at ${c.org} (${c.hours})` : ''}.`, 'Passport · care team');
      I.enrolled(g).forEach((t) => { const p = I.CONTINUITY[t.id]; if (p) line(`For ${t.short}, the Continuity Plan names ${p.contact.name} (${p.contact.role}) if the study changes or stops.`, `Continuity Plan, ${t.short}`); });
      line('In an emergency call 999. Out of hours, call 111.', 'NHS guidance');
      return out;
    }
    const byType = (type) => I.list(g, type);
    if (/\b(tests?|results?|scans?|eeg|mri)\b/.test(ql) && !/what (is|does) (an? )?/.test(ql)) {
      const ts = byType('test'); if (ts.length) { ts.forEach((n) => line(`${n.label}: ${n.status}, first mentioned ${fmt(n.date)}.`, srcOf('personal', GS.personal.byId[n.id] || n, g), n.id)); return out; }
    }
    if (/\b(medicines?|medications?|meds|drugs?|prescri\w*)\b/.test(ql)) {
      const ms = byType('medicine'); if (ms.length) { ms.forEach((n) => line(`${n.label}${n.dose ? ' (' + n.dose + ')' : ''}: ${n.status}.`, srcOf('personal', GS.personal.byId[n.id] || n, g), n.id)); return out; }
    }
    if (/\b(research|papers?|articles?|published|publications?|new studies)\b/.test(ql)) {
      const rs = I.researchFor(g);
      rs.slice(0, 4).forEach(({ a, rel }) => line(`${a.title} (${fmt(a.date)}): ${a.summary.split('. ')[0]}. Relevant because: ${rel[0].text}`, a.journal));
      if (rs.length) return out;
    }
    if (/\b(trials?|stud(y|ies))\b/.test(ql)) {
      const m = I.matchTrials(g);
      m.enrolled.forEach((t) => line(`${f.child} is taking part in ${t.short} (${t.title}). Registry status: ${t.status}.`, 'Trial registry (fictional entry)'));
      m.possible.forEach((t) => line(`${t.short} is recruiting and may be worth asking about: ${t.reasons.join(', ').toLowerCase()}. To discuss with ${f.child}'s specialist, not a sign of eligibility.`, 'Trial registry (fictional entry)'));
      if (m.enrolled.length || m.possible.length) return out;
    }
    // retrieval over all three graphs
    let toks = words(q).filter((t) => t !== f.child.toLowerCase()); toks = toks.concat(...toks.map((t) => SYN[t] || []));
    if (/\b(help|helped|helps|tips?|tried|works?|advice)\b/.test(ql)) {
      const cohorts = GS.community.nodes.filter((n) => n.kind === 'Cohort' && n.mine);
      cohorts.forEach((c) => {
        const facets = GS.community.links.filter((l) => l.source === c.id && l.rel === 'FAMILIES_SAY').map((l) => GS.community.byId[l.target]);
        const rel = toks.some((t) => (c.label + ' ' + c.short).toLowerCase().includes(t));
        if (rel || toks.length === 0) facets.forEach((h) => line(`Families with ${c.short.toLowerCase()} say: ${h.label}.`, `${c.n} families · ${I.COMMUNITY_LABEL}`));
      });
      if (out.lines.length) return out;
    }
    const scored = [];
    [['personal', 3], ['public', 2], ['community', 1]].forEach(([which, w]) => GS[which].nodes.forEach((n) => {
      if (n.hub || n.centre) return;
      const hay = `${n.label} ${n.kind} ${n.code || ''} ${which === 'personal' ? '' : n.sub || ''}`.toLowerCase();
      let s = 0; toks.forEach((t) => { if (hay.includes(t)) s += n.label.toLowerCase().includes(t) ? 2 : 1; });
      if (s) scored.push({ which, n, s: s * w });
    }));
    scored.sort((a, b) => b.s - a.s);
    const seen = new Set();
    scored.slice(0, 8).forEach(({ which, n }) => {
      if (out.lines.length >= 4) return; const key = n.code || n.label; if (seen.has(key + which)) return; seen.add(key + which);
      const text = I.graphWords(which, n, GS[which], g); if (!text) return;
      line(text, srcOf(which, n, g), which === 'personal' && n.fact ? n.id : null);
    });
    if (!out.lines.length) { out.found = false; line(`I can't find that in ${f.child}'s map or the trusted library, so I won't guess. ${f.careLead} is the best person to ask, or add what you know to the map.`, null); }
    return out;
  };
})(window.ITHA);
