/* Ithacare demo UI. Shared by all three styles; the theme decides nav placement and map style. */
(function (I) {
  const T = window.ITHACARE_THEME || { id: 'voyage', map: 'radial' };
  const KEY = 'ithacare-demo-v1';
  const app = document.getElementById('app');

  /* ---------------- state ---------------- */
  let S = load();
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { fid: 'lily', fam: {}, recent: [] }; } catch (e) { return { fid: 'lily', fam: {}, recent: [] }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
  function FS(fid) { fid = fid || S.fid; return (S.fam[fid] = S.fam[fid] || { added: [], customDocs: [], rejected: {}, notes: [], deleted: [], scopes: {}, circle: null, paused: false, packs: [], mentor: 'none', audit: [], chased: [], asked: [], verified: [] }); }
  const fam = () => I.FAMILIES[S.fid];
  const graph = () => I.buildGraph(fam(), FS());
  function audit(text) { FS().audit.unshift({ at: new Date().toISOString(), text }); }
  let U = null; // upload flow (not persisted)
  let P = null; // pack flow
  let hiddenTypes = [];

  /* ---------------- helpers ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = (s) => I.fmtDate(s);
  const ORDER = ['diagnosis', 'symptom', 'test', 'referral', 'medicine', 'trial', 'note', 'clinician'];
  const SHORT = { 'Delayed speech and language development': 'Speech delay', 'Sanfilippo syndrome type A (MPS IIIA)': 'MPS IIIA', 'Urine glycosaminoglycans (GAGs)': 'Urine GAGs', 'Enzyme assay (sulfamidase)': 'Enzyme assay', 'Genetic test (SGSH gene)': 'SGSH gene test', 'Recurrent otitis media': 'Ear infections', 'Global developmental delay': 'Dev. delay', 'Developmental regression': 'Loss of skills', 'Coarse facial features': 'Coarse features', 'Macrogol (Movicol)': 'Movicol', 'Whole genome sequencing': 'Genome test', 'Chromosomal microarray': 'Microarray', 'Hearing impairment': 'Hearing loss', 'Feeding difficulties': 'Feeding', 'Sleep disturbance': 'Sleep problems', 'Gait disturbance': 'Unsteady walking', 'General paediatrics': 'Paediatrics', 'Paediatric neurology': 'Neurology', 'Metabolic medicine': 'Metabolic team' };
  const short = (n) => { if (n.type === 'clinician') return n.label.replace(/^Dr (\w+) /, 'Dr '); if (n.type === 'trial') return n.label.replace(' study', ''); const s = SHORT[n.label] || n.label; return s.length > 17 ? s.slice(0, 16) + '…' : s; };
  const careTeam = (g) => I.list(g, 'clinician');
  const chip = (type, text) => `<span class="chip t-${type}">${esc(text || I.TYPES[type].label)}</span>`;
  const statusPill = (s) => `<span class="pill s-${esc(String(s).replace(/[^a-z]+/gi, '-'))}">${esc(s)}</span>`;
  const conf = (c) => `<span class="conf" title="Extraction confidence"><i style="width:${Math.round(c * 100)}%"></i></span><span class="conf-n">${Math.round(c * 100)}%</span>`;
  const planned = (t) => `<span class="planned">${esc(t || 'Planned')}</span>`;
  const docFacts = (doc) => { const rej = (FS().rejected[doc.id]) || []; return I.extract(doc.text, doc).filter((f) => !rej.includes(f.key)); };

  const ICON = {
    chat: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><path d="M8.5 9h7M8.5 12h4.5"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
    home: '<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    map: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="17" r="2.5"/><path d="M8 8l3 7M16 8l-3 7M8.4 6.8l7.2-.6"/>',
    explore: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8.5 17h7"/>',
    trials: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 14h9"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    nhs: '<path d="M4 7h16v12H4z"/><path d="M4 7l2-3h12l2 3M9 12h6M12 9v6"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
    check: '<path d="m5 12 4 4 10-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 6 4.8"/>',
    file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 7"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 18 6"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>'
  };
  const ic = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
  const LOGO = '<svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 7v20M20 9l9 15H20" fill="currentColor" opacity=".85"/><path d="M20 12l-7 12h7" fill="currentColor" opacity=".45"/><path d="M8 29c4 3 8 3 12 0s8-3 12 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  /* ---------------- shell ---------------- */
  const TABS = [['home', 'Home', 'home'], ['map', 'My story', 'map'], ['explore', 'Explore', 'explore'], ['chats', 'Chats', 'chat'], ['passport', 'Passport', 'passport'], ['trials', 'Trials', 'trials']];
  function shell() {
    const f = fam();
    app.innerHTML = `
      <div class="shell">
        <header class="topbar">
          <a class="brand" href="#home">${LOGO}<span class="brand-text"><span class="brand-name">Ithacare</span><span class="brand-tag">Where the odyssey meets care</span></span></a>
          <div class="top-actions">
            <button class="fam-switch" data-act="demo" aria-label="Switch family and demo controls"><span class="avatar">${esc(f.initials)}</span><span class="fam-name">${esc(f.child)}</span><span class="caret">▾</span></button>
          </div>
        </header>
        <nav class="nav" aria-label="Main">${TABS.map(([r, label, icon]) => `<a href="#${r}" data-tab="${r}">${ic(icon)}<span>${label}</span></a>`).join('')}</nav>
        <main id="view" class="view" tabindex="-1"></main>
        <footer class="illus">Illustrative data only · fictional families · not medical advice</footer>
      </div>
      <div id="sheet-root"></div><div id="toast" role="status" aria-live="polite"></div>`;
  }

  /* ---------------- router ---------------- */
  const VIEWS = { home, upload, map: mapView, explore, chats, passport, summary, carelead, trials, pack, watch };
  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const name = VIEWS[parts[0]] ? parts[0] : 'home';
    const view = document.getElementById('view');
    view.innerHTML = VIEWS[name](parts[1]);
    view.dataset.route = name; document.body.dataset.route = name;
    document.querySelectorAll('[data-tab]').forEach((a) => {
      const active = a.dataset.tab === name || (name === 'upload' && a.dataset.tab === 'home') || (['summary', 'carelead'].includes(name) && a.dataset.tab === 'passport') || (['pack', 'watch'].includes(name) && a.dataset.tab === 'trials');
      a.classList.toggle('active', active); if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    after(name);
  }
  function after(name) {
    if (name === 'map' && T.map === 'kg' && I.KG) { const g = graph(); I.KG.mount(document.getElementById('kg-root'), { g, openNode: nodeSheet, openDoc: (id) => A.doc({ dataset: { id } }), notify: openNotify, exportAI: openExport }); }
    if (name === 'map') { const sc = document.querySelector('.lanes-scroll'); if (sc) sc.scrollLeft = sc.scrollWidth; }
    if (name === 'explore') { const a = document.getElementById('ask-q'); if (a) a.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); A.ask(); } }); }
    if (name === 'explore') { const q = document.getElementById('explore-q'); if (q) q.addEventListener('input', () => { const v = q.value.toLowerCase().trim(); document.querySelectorAll('[data-search]').forEach((el) => { el.style.display = !v || el.dataset.search.toLowerCase().includes(v) || el.textContent.toLowerCase().includes(v) ? '' : 'none'; }); }); }
  }
  function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }
  function go(h) { if (location.hash === h) rerender(); else location.hash = h; }

  /* ---------------- sheet + toast ---------------- */
  function sheet(html, cls) {
    const root = document.getElementById('sheet-root');
    root.innerHTML = `<div class="scrim" data-act="close"></div><div class="sheet ${cls || ''}" role="dialog" aria-modal="true"><button class="sheet-x" data-act="close" aria-label="Close">${ic('x')}</button><div class="sheet-body">${html}</div></div>`;
    requestAnimationFrame(() => root.classList.add('open'));
    document.body.classList.add('no-scroll');
  }
  function closeSheet() { const root = document.getElementById('sheet-root'); root.classList.remove('open'); root.innerHTML = ''; document.body.classList.remove('no-scroll'); }
  let toastT;
  function toast(msg) { const t = document.getElementById('toast'); t.innerHTML = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600); }

  /* ================= VIEWS ================= */
  function pageHead(title, sub, extra) { return `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p class="lede">${sub}</p>` : ''}</div>${extra || ''}</div>`; }

  function flagItem(gp) {
    const chased = FS().chased.includes(gp.id);
    const label = { high: 'Needs attention', new: 'New', watch: 'Watching' }[gp.level];
    return `<div class="flag flag-${gp.level}">
      <span class="flag-ic">${ic(gp.level === 'watch' ? 'eye' : gp.level === 'new' ? 'spark' : 'alert')}</span>
      <div class="flag-body"><span class="flag-kind">${label}</span><b>${esc(gp.title)}</b><p>${esc(gp.detail)}</p>
      <div class="flag-actions">${gp.href ? `<a class="btn sm" href="${gp.href}">${esc(gp.action)}</a>` : gp.action ? (chased ? `<span class="done">${ic('check')} Sent to care lead</span>` : `<button class="btn sm" data-act="chase" data-id="${esc(gp.id)}">${esc(gp.action)}</button>`) : ''}
      ${!gp.href && !gp.id.startsWith('trial') ? `<button class="link" data-act="node" data-id="${esc(gp.id)}">Show on map</button>` : ''}</div></div></div>`;
  }

  function home() {
    const g = graph(); const f = fam(); const gaps = I.gaps(g);
    const facts = Object.values(g.nodes).filter((n) => n.type !== 'clinician');
    const latest = g.docs[g.docs.length - 1];
    const sum = I.summarise(latest, docFacts(latest), f, g);
    const enrolled = I.enrolled(g);
    const appts = f.appointments.filter((a) => a.date >= I.TODAY).sort((a, b) => a.date.localeCompare(b.date));
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const top = gaps.filter((x) => x.level !== 'watch');
    return `
      <section class="hero">
        <h1>${esc(f.child)}'s story</h1>
        <p class="hero-sub"><span class="greet">${greet}, ${esc(f.carer)}.</span> ${esc(f.blurb)}</p>
        <div class="stats">
          <a href="#map"><b>${facts.length}</b><span>facts on the map</span></a>
          <a href="#passport"><b>${g.docs.length}</b><span>letters</span></a>
          <a href="#passport"><b>${careTeam(g).length}</b><span>in the care team</span></a>
        </div>
      </section>

      <section class="card cta">
        <div class="cta-text"><h2>Just back from an appointment?</h2><p>Add the clinic letter. Ithacare pulls out the facts, explains them simply and spots anything that needs chasing.</p></div>
        <div class="cta-actions">
          <a class="btn primary" href="#upload">${ic('upload')} Add a letter</a>
          <button class="btn ghost" data-act="planned" data-what="nhs">${ic('nhs')} Import from NHS App ${planned()}</button>
        </div>
      </section>

      <section class="block">
        <div class="block-head"><h2>Needs attention</h2><span class="count">${top.length}</span></div>
        ${top.length ? top.slice(0, 4).map(flagItem).join('') : `<div class="empty">${ic('check')} Nothing needs chasing right now.</div>`}
        ${gaps.length > top.length ? `<details class="more"><summary>Also watching (${gaps.length - top.length})</summary>${gaps.filter((x) => x.level === 'watch').map(flagItem).join('')}</details>` : ''}
      </section>

      <div class="grid-2">
        <section class="card latest">
          <div class="block-head"><h2>Latest letter, in plain words</h2></div>
          <p class="meta">${ic('file')} ${esc(latest.title)} · ${fd(latest.date)}</p>
          <ul class="plain">${sum.lines.slice(1, 5).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
          <div class="row"><button class="btn sm ghost" data-act="doc" data-id="${latest.id}">Read the letter</button><button class="btn sm ghost" data-act="questions">Questions for next time</button></div>
        </section>

        <section class="card">
          <div class="block-head"><h2>Coming up</h2></div>
          ${appts.length ? `<ul class="appts">${appts.map((a) => `<li><span class="date-badge"><b>${I.fmtDate(a.date, { day: 'numeric' })}</b>${I.fmtDate(a.date, { month: 'short' })}</span><div><b>${esc(a.label)}</b><p>${esc(a.where)}</p></div></li>`).join('')}</ul>` : '<p class="muted">No appointments on file.</p>'}
          <div class="row"><a class="btn sm ghost" href="#summary">${ic('file')} Specialist summary</a></div>
        </section>
      </div>

      ${enrolled.length ? `<section class="card watch-mini ${FS().paused ? 'is-alert' : ''}">
        <span class="radar">${ic('radar')}</span>
        <div><h2>Programme Watch</h2><p>${FS().paused ? '<b>HALO-3A has been paused.</b> Your plan B is ready.' : `Watching ${enrolled.map((t) => esc(t.short)).join(', ')} every day. All quiet. Continuity Plan attached.`}</p></div>
        <a class="btn sm ${FS().paused ? 'primary' : 'ghost'}" href="#${FS().paused ? 'watch' : 'trials'}">${FS().paused ? 'Open plan B' : 'View'}</a>
      </section>` : ''}

      <section class="card note-card">
        <div class="block-head"><h2>Log something from home</h2></div>
        <p class="muted">What happens between appointments matters. Notes are private unless you share them.</p>
        <textarea id="note-text" rows="2" placeholder="e.g. Slept through for the first time in weeks after the new routine"></textarea>
        <div class="row"><button class="btn sm primary" data-act="addnote">${ic('pen')} Save note</button></div>
      </section>`;
  }


  /* ---------- Capture: log a symptom or add a letter, AI links it into the graph ---------- */
  let LOG = { mode: 'symptom', step: 'write', text: '', date: I.TODAY, found: [] };
  function captureCard() {
    const f = fam(); const g = graph();
    const tabs = `<div class="cap-tabs" role="tablist"><button role="tab" data-act="capmode" data-mode="symptom" aria-selected="${LOG.mode === 'symptom'}">${ic('pen')} Log a symptom</button><button role="tab" data-act="capmode" data-mode="letter" aria-selected="${LOG.mode === 'letter'}">${ic('upload')} Upload a letter</button></div>`;
    let body = '';
    if (LOG.mode === 'letter') {
      const avail = f.newDocs.filter((x) => !FS().added.includes(x.id));
      body = `<p class="cap-help">Add a clinic letter. AI reads it, finds symptoms, tests, medicines and referrals, and links each one into ${esc(f.child)}'s map with the letter as its source. You check everything first.</p>
        <div class="cap-letters">${avail.map((d) => `<button class="doc-pick" data-act="pickdoc" data-id="${d.id}">${ic('file')}<div><b>${esc(d.title.replace(' (new)', ''))}</b><span>${esc(d.author)} · ${fd(d.date)}</span></div></button>`).join('')}
        <a class="btn ghost" href="#upload">${ic('camera')} Photograph or paste a letter</a></div>`;
    } else if (LOG.step === 'suggest') {
      const links = (code) => Object.values(g.nodes).filter((n) => (n.about || []).includes(code) && n.type !== 'note').map((n) => n.label);
      body = `<blockquote class="cap-quote">${esc(LOG.text)}<span>${fd(LOG.date)}</span></blockquote>
        ${LOG.found.length ? `<p class="cap-ai">${ic('spark')} AI matched this to:</p><ul class="cap-found">${LOG.found.map((e) => { const on = !!g.nodes['symptom:' + e.code]; const l = links(e.code);
          return `<li><label><input type="checkbox" checked data-code="${e.code}"><span><b>${esc(e.label)}</b> <code>${esc(e.code)}</code><br><small>${on ? 'Already on the map: adds a new dated report from home' : 'New on the map, in Body'}${l.length ? ` · links to ${esc(l.slice(0, 3).join(', '))}` : ''}</small></span></label></li>`; }).join('')}</ul>`
          : `<p class="cap-ai">${ic('spark')} No standard symptom matched. It will be saved as a family note in Daily life, in your words.</p>`}
        <div class="cap-row"><button class="btn primary" data-act="capadd">${ic('check')} Add to the map</button><button class="btn ghost" data-act="capedit">Edit</button></div>`;
    } else {
      body = `<label class="cap-label" for="cap-text">What did you notice?</label>
        <textarea id="cap-text" rows="3" placeholder="In your own words, e.g. Woke four times last night and seemed unsteady on the stairs">${esc(LOG.text)}</textarea>
        <div class="cap-row"><label class="cap-date">When <input type="date" id="cap-date" value="${LOG.date}" max="${I.TODAY}"></label><button class="btn primary" data-act="capfind">${ic('spark')} Add with AI</button></div>
        <p class="cap-help">AI matches your words to standard symptom codes and links them to the right places on the map. Nothing is added until you check it.</p>`;
    }
    return `<section class="card capture"><h2>Add to ${esc(f.child)}'s story</h2>${tabs}${body}</section>`;
  }
  function openNotify(ids) {
    const f = fam(); const g = graph(); const pend = I.pendingForCare(g); const sel = ids && ids.length ? ids : pend.map((n) => n.id);
    const list = pend.concat((ids || []).map((id) => g.nodes[id]).filter((n) => n && !pend.includes(n)));
    sheet(`<h2>Notify ${esc(f.careLead)}</h2><p class="muted">${esc(f.child)}'s care coordinator. Sent through Ithacare ${planned('Demo')}</p>
      ${list.length ? `<h3>New since your last update</h3><ul class="notify-list">${list.map((n) => `<li><label><input type="checkbox" ${sel.includes(n.id) ? 'checked' : ''} data-nid="${esc(n.id)}"><span><b>${esc(n.label)}</b><small>${esc(I.TYPES[n.type].label)} · ${fd(n.date)}</small></span></label></li>`).join('')}</ul>` : `<p>${ic('check')} Everything on the map has already been shared.</p>`}
      <label class="notify-msg">Message (optional)<textarea id="notify-msg" rows="3" placeholder="What would you like them to know or do?"></textarea></label>
      <label class="notify-urgent"><input type="checkbox" id="notify-urgent"> This needs a reply today</label>
      <p class="small muted">For an emergency call 999. Out of hours, call 111.</p>
      <button class="btn notify big" data-act="notifysend">${ic('alert')} Send to ${esc(f.careLead)}</button>`);
  }
  let EXP = { fmt: 'md' };
  function exportText() {
    const g = graph(); const f = fam(); const GS = I.threeGraphs(g);
    const initials = !document.getElementById('exp-names') || document.getElementById('exp-names').checked;
    const careOnly = document.getElementById('exp-care') && document.getElementById('exp-care').checked;
    const who = initials ? f.initials : f.child + ' ' + f.surname;
    const P = GS.personal; const facts = P.nodes.filter((n) => n.fact && (!careOnly || (n.scopes || []).includes('care')));
    const ids = new Set(facts.map((n) => n.id));
    const src = (n) => { const d = (n.src || []).map((id) => g.docById[id]).filter(Boolean)[0]; return d ? `${d.title.replace(' (new)', '')} (${initials ? 'clinician' : d.author}, ${d.date})` : 'family log'; };
    if (EXP.fmt === 'json') {
      return JSON.stringify({ '@context': { hpo: 'http://purl.obolibrary.org/obo/HP_', orpha: 'http://www.orpha.net/ORDO/Orphanet_' }, generated: I.TODAY, subject: who, age: f.age, note: 'Illustrative data. Use only these facts; say when something is not present. Information, not diagnosis.',
        facts: facts.map((n) => ({ id: n.id, type: n.type, label: n.label, code: n.code, status: n.status, date: n.date, source: src(n), sharedWith: n.scopes, careCoordinator: n.notified ? 'updated ' + n.notified : n.pending ? 'not yet shared' : 'known' })),
        relations: P.links.filter((l) => ids.has(l.source) && ids.has(l.target)).map((l) => [l.source, l.rel, l.target]) }, null, 2);
    }
    const rel = P.links.filter((l) => ids.has(l.source) && ids.has(l.target));
    const pub = I.conditionCodes(g).map((c) => GS.public.byId['cond:' + c]).filter(Boolean);
    return [`# Ithacare knowledge graph: ${who}, age ${f.age}`, `Exported ${I.TODAY}. Illustrative data.`, '',
      '## Rules for the assistant', '- Use only the facts below. Each has a date and a source.', '- If something is not here, say you do not know. Do not guess.', '- This is information, not a diagnosis. Trials are things to discuss with the specialist, not eligibility.', '',
      `## Facts (${facts.length})`, ...facts.map((n) => `- [${n.kind}] ${n.label}${n.code && !/mapping|service|family/.test(n.code) ? ' (' + n.code + ')' : ''}; status: ${n.status}; first noted ${n.date}; source: ${src(n)}; shared with: ${(n.scopes || []).join(', ') || 'family only'}; care coordinator: ${n.notified ? 'updated ' + n.notified : n.pending ? 'not yet shared' : 'known'}`), '',
      `## Relations (${rel.length})`, ...rel.map((l) => `- ${P.byId[l.source].label} --${l.rel}--> ${P.byId[l.target].label}`), '',
      '## What is known (trusted sources)', ...pub.map((n) => `- ${I.graphWords('public', n, GS.public, g)} Source: ${n.source}.`), '',
      `## Care team`, `- Care coordinator: ${initials ? 'named in app' : f.careLead}`, ...careTeam(g).map((c) => `- ${initials ? c.plain : c.label + ', ' + c.plain}`)].join('\n');
  }
  function openExport() {
    sheet(`<h2>Export for AI</h2><p class="muted">A plain-text copy of ${esc(fam().child)}'s knowledge graph to paste into an AI assistant as context. Every fact keeps its date and source, with instructions not to guess.</p>
      <div class="kg-seg exp-fmt"><button data-act="expfmt" data-f="md" aria-pressed="${EXP.fmt === 'md'}">Markdown</button><button data-act="expfmt" data-f="json" aria-pressed="${EXP.fmt === 'json'}">JSON</button></div>
      <label class="exp-opt"><input type="checkbox" id="exp-names" checked data-act="expopt"> Use initials instead of names</label>
      <label class="exp-opt"><input type="checkbox" id="exp-care" data-act="expopt"> Only facts shared with the care team</label>
      <textarea id="exp-out" class="exp-out" rows="12" readonly></textarea>
      <div class="row"><button class="btn primary" data-act="expcopy">${ic('check')} Copy to clipboard</button></div>
      <p class="small muted">Check what you share. Public AI tools may keep what you paste.</p>`);
    document.getElementById('exp-out').value = exportText();
  }

  /* ---------- Chats with other families ---------- */
  let CHAT = null;
  function chatTime(t) { const [d, hm] = t.split(' '); return (d === I.TODAY ? 'Today' : I.fmtDate(d, { day: 'numeric', month: 'short' })) + ' ' + hm; }
  function chatRooms() {
    const g = graph(); const f = fam(); const conds = I.conditionCodes(g); const mine = I.communityFor(g).map((c) => c.id);
    const rooms = I.CHAT_ROOMS.filter((r) => conds.includes(r.cond)).map((r) => Object.assign({}, r, { mine: r.cohort && mine.includes(r.cohort) }));
    if (FS().mentor === 'matched') rooms.unshift({ id: 'mentor', title: f.mentor.who, mentor: true, host: f.charity, members: 2, msgs: I.MENTOR_THREAD[f.id] || [] });
    Object.entries(FS().requests || {}).filter(([, v]) => v === 'matched').forEach(([id]) => { const d = I.FAMILY_DIRECTORY.find((x) => x.id === id); if (d) rooms.splice(1, 0, { id: 'dm-' + id, title: d.who, mentor: true, host: f.charity, members: 2, msgs: [{ who: d.who, t: I.TODAY + ' 09:30', text: `Hello ${f.carer}, thanks for reaching out. ${d.detail} Happy to share what helped.` }] }); });
    return rooms;
  }
  function msgsOf(r) { return r.msgs.concat(((FS().chats || {})[r.id]) || []); }
  function chats() {
    const f = fam(); const charity = I.CHARITIES[f.charity].name; const fs = FS(); fs.read = fs.read || {};
    const rooms = chatRooms();
    if (CHAT) {
      const r = rooms.find((x) => x.id === CHAT); if (!r) { CHAT = null; return chats(); }
      fs.read[r.id] = msgsOf(r).length; save();
      const host = I.CHARITIES[r.host] ? I.CHARITIES[r.host].name : charity;
      return `<div class="chat-top"><button class="btn sm ghost" data-act="chatback">${ic('back')} All chats</button></div>
        <section class="chat-room">
          <header class="chat-head"><span class="chat-av ${r.mentor ? 'm' : ''}">${ic(r.mentor ? 'heart' : 'users')}</span><div><h1>${esc(r.title)}</h1><p>${r.mentor ? 'One-to-one · both families said yes' : `${r.members} families`} · moderated with ${esc(host)}</p></div></header>
          <p class="chat-rule">Families share what it was like for them. It is not medical advice: check changes with your own care team.</p>
          <ol class="chat-msgs">${msgsOf(r).map((m) => `<li class="msg ${m.me ? 'me' : ''} ${m.mod ? 'mod' : ''}"><div class="msg-meta"><b>${esc(m.me ? 'You' : m.who)}</b><span>${chatTime(m.t)}</span></div><p>${esc(m.text)}</p></li>`).join('')}</ol>
          <div class="chat-compose"><label class="sr-only" for="chat-text">Message</label><textarea id="chat-text" rows="2" placeholder="Write to ${r.mentor ? esc(r.title) : 'the group'}"></textarea><button class="btn primary" data-act="chatsend" data-id="${esc(r.id)}">${ic('send')} Send</button></div>
          <p class="chat-foot">You appear as "Parent of a ${f.age}-year-old". Nothing from ${esc(f.child)}'s map is shared unless you write it here. <button class="link" data-act="chatreport">Report a message</button></p>
        </section>`;
    }
    const row = (r) => { const ms = msgsOf(r); const last = ms[ms.length - 1]; const unread = Math.max(0, ms.length - (fs.read[r.id] || 0));
      return `<li><button class="chat-row" data-act="openchat" data-id="${esc(r.id)}"><span class="chat-av ${r.mentor ? 'm' : ''}">${ic(r.mentor ? 'heart' : 'users')}</span>
        <span class="chat-main"><span class="chat-title">${esc(r.title)}${r.mine ? ' <span class="chat-tag">Your group</span>' : ''}</span><span class="chat-sub">${r.mentor ? 'Your mentor' : `${r.members} families · ${esc((I.CHARITIES[r.host] || {}).name || charity)}`}</span>
        ${last ? `<span class="chat-last">${esc(last.me ? 'You' : last.who)}: ${esc(last.text)}</span>` : ''}</span>
        <span class="chat-side"><span class="chat-when">${last ? chatTime(last.t) : ''}</span>${unread ? `<span class="chat-unread" aria-label="${unread} unread">${unread}</span>` : ''}</span></button></li>`; };
    const groups = rooms.filter((r) => !r.mentor); const mentorRoom = rooms.find((r) => r.mentor);
    return `${pageHead('Chats', `Talk with families in a similar place. Every room is moderated with ${esc(charity)}.`)}
      <section class="block"><div class="block-head"><h2>One-to-one</h2></div>
        ${mentorRoom ? `<ul class="chat-list">${row(mentorRoom)}</ul>` : `<div class="card mentor"><div class="mentor-head"><span class="mentor-av">${ic('heart')}</span><div><h3>${esc(f.mentor.who)} has been through this</h3><p class="small muted">Matched on ${f.mentor.matchedOn.map(esc).join(', ').toLowerCase()}</p></div></div><p>${esc(f.mentor.detail)}</p>
          ${fs.mentor === 'none' ? `<button class="btn primary" data-act="mentor">${ic('users')} Ask to chat</button><p class="muted small">Double opt-in: a chat only opens if they say yes too.</p>` : `<div class="pending">${ic('eye')} Request sent. They see a short anonymous profile and can say yes or no.</div><button class="btn sm ghost" data-act="mentoryes">Demo: simulate their yes</button>`}</div>`}
      </section>
      <section class="block"><div class="block-head"><h2>Group chats</h2><span class="count">${groups.length}</span></div><ul class="chat-list">${groups.map(row).join('')}</ul>
        <p class="muted small">Groups are open to families who share a condition, age band or symptom pattern. ${esc(I.COMMUNITY_LABEL)}.</p></section>`;
  }

  /* ---------- Upload + extraction ---------- */
  function upload() {
    const f = fam();
    if (!U) U = { step: 'choose' };
    if (U.step === 'choose') {
      const avail = f.newDocs.filter((x) => !FS().added.includes(x.id));
      return `${pageHead('Add a letter', 'Upload, photograph or paste a clinic letter. You check everything before it is added.', `<a class="btn ghost sm" href="#home">${ic('back')} Home</a>`)}
        <section class="block">
          <h2 class="h-sm">Sample letter for the demo</h2>
          ${avail.length ? avail.map((d) => `<button class="doc-pick" data-act="pickdoc" data-id="${d.id}">${ic('file')}<div><b>${esc(d.title.replace(' (new)', ''))}</b><span>${esc(d.author)} · ${fd(d.date)}</span></div>${ic('arrow')}</button>`).join('') : `<div class="empty">The sample letter has already been added. Use <button class="link" data-act="demo">Demo → Reset</button> to replay.</div>`}
        </section>
        <div class="grid-2">
          <section class="card">
            <h2 class="h-sm">${ic('camera')} Photograph a letter</h2>
            <p class="muted">Text recognition (OCR) is planned. In this demo the photo is attached and the sample letter text is used.</p>
            <label class="btn ghost sm file-btn">${ic('camera')} Choose photo<input type="file" accept="image/*" data-change="photo" hidden></label>
          </section>
          <section class="card">
            <h2 class="h-sm">${ic('nhs')} From the NHS App</h2>
            <p class="muted">With NHS login, bring in letters from your GP record or Patients Know Best.</p>
            <button class="btn ghost sm" data-act="planned" data-what="nhs">Import ${planned()}</button>
          </section>
        </div>
        <section class="card">
          <h2 class="h-sm">${ic('pen')} Or paste the text</h2>
          <p class="muted">Try any letter text. The demo extractor recognises a small set of symptoms, tests, medicines and referrals.</p>
          <textarea id="paste-text" rows="6" placeholder="Paste letter text here…"></textarea>
          <div class="form-row"><label>Letter date<input type="date" id="paste-date" value="${I.TODAY}"></label><label>From<input id="paste-author" placeholder="e.g. Dr Smith, neurology"></label></div>
          <button class="btn primary" data-act="pastedoc">${ic('spark')} Extract facts</button>
        </section>`;
    }
    if (U.step === 'extract') {
      const steps = ['Reading the letter', 'Finding symptoms, tests, medicines and referrals', 'Matching to standard codes (HPO, Orphanet)', 'Checking against ' + f.child + "'s map for gaps"];
      return `${pageHead('Reading the letter…', esc(U.doc.title))}
        <section class="card extracting">${steps.map((s, i) => `<div class="xstep ${i < U.tick ? 'done' : i === U.tick ? 'doing' : ''}"><span class="xdot">${i < U.tick ? ic('check') : ''}</span>${esc(s)}</div>`).join('')}
        <p class="muted small">Demo: rules over a local code list. Pilot: an LLM with structured output, checked against HPO/ORPHA/SNOMED lookups.</p></section>`;
    }
    if (U.step === 'review') {
      const g = graph();
      const n = U.facts.filter((x) => U.accept[x.key]).length;
      return `${pageHead('Check what we found', `${U.facts.length} facts in ${esc(U.doc.title.replace(' (new)', ''))}. Untick anything that is wrong.`)}
        <div class="review">
          <section class="card letter"><p class="meta">${ic('file')} ${esc(U.doc.author)} · ${esc(U.doc.role || '')} · ${fd(U.doc.date)}</p><div class="letter-text">${highlight(U.doc.text, U.facts)}</div></section>
          <section class="facts">
            ${U.facts.length ? U.facts.map((x) => { const exists = !!g.nodes[x.key]; return `<label class="fact ${U.accept[x.key] ? '' : 'off'}">
              <input type="checkbox" ${U.accept[x.key] ? 'checked' : ''} data-act="togglefact" data-key="${esc(x.key)}">
              <div class="fact-main">${chip(x.type)} <b>${esc(x.label)}</b>${x.dose ? ` <span class="muted">· ${esc(x.dose)}</span>` : ''}
                <div class="fact-meta">${/^(HP|ORPHA|DEMO)/.test(x.code) ? `<code>${esc(x.code)}</code>` : ''} ${statusPill(x.status)} ${exists ? '<span class="tag">Already on map · new source</span>' : '<span class="tag new">New</span>'}</div>
                <div class="fact-conf">${conf(x.conf)}</div></div></label>`; }).join('') : '<div class="empty">No facts recognised. In the pilot an LLM handles free text; here only the demo code list is used.</div>'}
            <button class="btn primary block-btn" data-act="commit" ${n ? '' : 'disabled'}>${ic('check')} Add ${n} fact${n === 1 ? '' : 's'} to ${esc(f.child)}'s map</button>
          </section>
        </div>`;
    }
    if (U.step === 'done') {
      const g = graph();
      const sum = I.summarise(U.doc, U.facts.filter((x) => U.accept[x.key]), f, g);
      return `${pageHead('Added to ' + esc(f.child) + "'s map", 'Here is what the letter means, and what to do next.')}
        <section class="card summary-card"><h2>${ic('spark')} In plain words</h2><ul class="plain">${sum.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
          <p class="cite">Source: ${esc(U.doc.title.replace(' (new)', ''))}, ${fd(U.doc.date)}. Information, not diagnosis.</p></section>
        ${sum.flags.length ? `<section class="block"><div class="block-head"><h2>Flags</h2></div>${sum.flags.map(flagItem).join('')}</section>` : ''}
        <section class="card"><h2>Questions for next time</h2><ol class="questions">${sum.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>
          <p class="muted small">Saved to the specialist summary.</p></section>
        <div class="row center"><a class="btn primary" href="#map">${ic('map')} See it on the map</a><a class="btn ghost" href="#home">Home</a></div>`;
    }
    return '';
  }
  function highlight(text, facts) {
    const spans = facts.slice().sort((a, b) => a.start - b.start); let out = ''; let i = 0;
    spans.forEach((x) => { if (x.start < i) return; out += esc(text.slice(i, x.start)) + `<mark class="hl t-${x.type}" title="${esc(x.label)}">${esc(text.slice(x.start, x.end))}</mark>`; i = x.end; });
    return (out + esc(text.slice(i))).replace(/\n/g, '<br>');
  }
  function startExtract(doc) {
    U = { step: 'extract', doc, tick: 0, facts: I.extract(doc.text, doc), accept: {} };
    U.facts.forEach((x) => { U.accept[x.key] = true; });
    go('#upload');
    const tickF = () => { if (!U || U.step !== 'extract') return; U.tick++; if (U.tick >= 4) { U.step = 'review'; } rerender(); if (U.step === 'extract') setTimeout(tickF, 600); };
    setTimeout(tickF, 600);
  }

  /* ---------- Map ---------- */
  function mapView() {
    const g = graph(); const f = fam();
    if (T.map === 'kg') { const pend = I.pendingForCare(g).length; return `${pageHead(esc(f.child) + "'s story", '', `<button class="btn notify" data-act="notify">${ic('alert')} Notify care coordinator${pend ? ` <span class="nbadge">${pend}</span>` : ''}</button>`)}${captureCard()}<div id="kg-root"></div>`; }
    const present = ORDER.filter((t) => Object.values(g.nodes).some((n) => n.type === t));
    const nodes = Object.values(g.nodes).filter((n) => !hiddenTypes.includes(n.type));
    const svg = T.map === 'lanes' ? mapLanes(g, nodes) : T.map === 'force' ? mapForce(g, nodes) : mapRadial(g, nodes);
    return `${pageHead(esc(f.child) + "'s map", 'Every dot is a fact from a letter or a note. Tap one to see where it came from.')}
      <div class="legend">${present.map((t) => `<button class="legend-item t-${t} ${hiddenTypes.includes(t) ? 'off' : ''}" data-act="filtertype" data-type="${t}"><i></i>${I.TYPES[t].plural}</button>`).join('')}</div>
      <div class="map-wrap map-${T.map}">${svg}</div>
      ${S.recent.length ? `<p class="muted small center">${ic('spark')} Glowing dots were added from the latest letter.</p>` : ''}
      <details class="more list-view"><summary>List view</summary>${present.filter((t) => !hiddenTypes.includes(t)).map((t) => `<h3 class="h-sm">${I.TYPES[t].plural}</h3><ul class="node-list">${I.list(g, t).map((n) => `<li><button class="link" data-act="node" data-id="${esc(n.id)}">${esc(n.label)}</button> ${statusPill(n.status)}</li>`).join('')}</ul>`).join('')}</details>`;
  }
  const nodeG = (n, x, y, r, labelPos) => {
    const isNew = S.recent.includes(n.id);
    return `<g class="node t-${n.type} ${isNew ? 'is-new' : ''}" data-act="node" data-id="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.label)}">
      ${isNew ? `<circle class="halo" cx="${x}" cy="${y}" r="${r + 7}"/>` : ''}<circle class="dot" cx="${x}" cy="${y}" r="${r}"/>
      ${labelPos ? `<text x="${labelPos.x}" y="${labelPos.y}" text-anchor="${labelPos.anchor || 'middle'}" ${labelPos.rot ? `transform="rotate(${labelPos.rot} ${labelPos.x} ${labelPos.y})"` : ''}>${esc(short(n))}</text>` : ''}</g>`;
  };
  function mapRadial(g, nodes) {
    const W = 640, H = 520, cx = W / 2, cy = H / 2; const pos = {}; let out = '';
    const facts = nodes.filter((n) => n.type !== 'clinician');
    const cats = ORDER.filter((t) => t !== 'clinician' && facts.some((n) => n.type === t));
    const total = cats.reduce((s, t) => s + Math.max(2, facts.filter((n) => n.type === t).length), 0);
    let a0 = -Math.PI / 2; let sectors = '';
    cats.forEach((t, ci) => {
      const items = facts.filter((n) => n.type === t); const span = (2 * Math.PI * Math.max(2, items.length)) / total;
      items.forEach((n, i) => { const a = a0 + (span * (i + 0.5)) / items.length; const r = items.length > 3 ? (i % 2 ? 190 : 140) : 165; pos[n.id] = { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), a }; });
      const am = a0 + span / 2; const large = span > Math.PI ? 1 : 0;
      const R1 = 112, R2 = 214;
      const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
      sectors += `<path class="sector t-${t} ${ci % 2 ? 'odd' : ''}" d="M${p(R1, a0)} A${R1} ${R1} 0 ${large} 1 ${p(R1, a0 + span)} L${p(R2, a0 + span)} A${R2} ${R2} 0 ${large} 0 ${p(R2, a0)}Z"/>`;
      if (span > 0.55) sectors += `<text class="sector-label" x="${(cx + 92 * Math.cos(am)).toFixed(1)}" y="${(cy + 92 * Math.sin(am) + 3).toFixed(1)}" text-anchor="middle">${esc(I.TYPES[t].plural)}</text>`;
      a0 += span;
    });
    out += `<svg class="map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Personal map">${sectors}`;
    out += `<circle class="ring" cx="${cx}" cy="${cy}" r="140"/><circle class="ring" cx="${cx}" cy="${cy}" r="190"/>`;
    facts.forEach((n) => { const p = pos[n.id]; out += `<line class="edge" x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}"/>`; });
    facts.forEach((n) => {
      const p = pos[n.id]; const c = Math.cos(p.a); const s = Math.sin(p.a);
      const anchor = c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle';
      out += nodeG(n, p.x.toFixed(1), p.y.toFixed(1), n.type === 'diagnosis' ? 10 : 7, { x: (p.x + c * 13).toFixed(1), y: (p.y + s * 13 + 4).toFixed(1), anchor });
    });
    out += `<g class="node patient" data-act="nav" data-href="#passport"><circle class="dot" cx="${cx}" cy="${cy}" r="34"/><text x="${cx}" y="${cy + 5}" text-anchor="middle">${esc(fam().child)}</text></g></svg>`;
    return out;
  }
  function mapLanes(g, nodes) {
    const f = fam();
    const lanes = ORDER.filter((t) => t !== 'clinician' && nodes.some((n) => n.type === t));
    const appts = f.appointments;
    const all = nodes.filter((n) => n.type !== 'clinician');
    const minD = all.reduce((m, n) => (n.date < m ? n.date : m), I.TODAY);
    const maxD = appts.reduce((m, a) => (a.date > m ? a.date : m), I.TODAY);
    const start = new Date(minD.slice(0, 7) + '-01T12:00:00'); start.setMonth(start.getMonth() - 2);
    const end = new Date(maxD + 'T12:00:00'); end.setMonth(end.getMonth() + 2);
    const days = (end - start) / 86400000; const ppd = 0.72; const W = Math.max(720, days * ppd) + 140; const laneH = 84; const top = 34;
    const H = top + (lanes.length + 1) * laneH;
    const X = (s) => 20 + ((new Date(s + 'T12:00:00') - start) / 86400000) * ppd;
    let svg = `<svg class="map-svg lanes" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Timeline map">`;
    lanes.concat(['appt']).forEach((t, i) => { svg += `<rect class="lane ${i % 2 ? 'odd' : ''}" x="0" y="${top + i * laneH}" width="${W}" height="${laneH}"/>`; });
    for (let y = start.getFullYear(); y <= end.getFullYear(); y++) for (let m = 0; m < 12; m += 3) {
      const dt = new Date(y, m, 1, 12); if (dt < start || dt > end) continue; const x = X(dt.toISOString().slice(0, 10));
      svg += `<line class="tick ${m === 0 ? 'year' : ''}" x1="${x}" y1="${top}" x2="${x}" y2="${H}"/><text class="tick-label" x="${x + 4}" y="${top - 10}">${m === 0 ? y : dt.toLocaleDateString('en-GB', { month: 'short' })}</text>`;
    }
    const tx = X(I.TODAY); svg += `<line class="today" x1="${tx}" y1="${top - 6}" x2="${tx}" y2="${H}"/><text class="today-label" x="${tx + 4}" y="${H - 6}">Today</text>`;
    lanes.forEach((t, i) => {
      const rowEnd = [-1e9, -1e9, -1e9];
      I.list({ nodes: Object.fromEntries(all.filter((n) => n.type === t).map((n) => [n.id, n])) }).forEach((n) => {
        const x = X(n.date); const xu = X(n.updated);
        let r = rowEnd.findIndex((e) => e < x - 6); if (r < 0) r = rowEnd.indexOf(Math.min(...rowEnd));
        rowEnd[r] = x + 14 + short(n).length * 6.3;
        const y = top + i * laneH + 18 + r * 24;
        if (xu - x > 4) svg += `<line class="span t-${n.type}" x1="${x}" y1="${y}" x2="${xu}" y2="${y}"/>`;
        svg += nodeG(n, x.toFixed(1), y, n.type === 'diagnosis' ? 8 : 6, { x: (x + 11).toFixed(1), y: (y + 4).toFixed(1), anchor: 'start' });
      });
    });
    const ay = top + lanes.length * laneH + laneH / 2 + 10;
    appts.forEach((a, k) => { const x = X(a.date); const yy = ay - 22 + (k % 3) * 22; svg += `<g class="appt"><circle cx="${x}" cy="${yy}" r="6"/><text x="${x + 10}" y="${yy + 4}">${esc(a.label)} · ${I.fmtDate(a.date, { day: 'numeric', month: 'short' })}</text></g>`; });
    svg += '</svg>';
    const labels = `<div class="lane-labels" style="padding-top:${top}px">${lanes.map((t) => `<div class="lane-label t-${t}" style="height:${laneH}px"><i></i>${I.TYPES[t].plural}</div>`).join('')}<div class="lane-label t-appt" style="height:${laneH}px"><i></i>Coming up</div></div>`;
    return `<div class="lanes-box">${labels}<div class="lanes-scroll">${svg}</div></div>`;
  }
  function mapForce(g, nodes) {
    const W = 560, H = 600, cx = W / 2, cy = H / 2;
    const ids = nodes.map((n) => n.id);
    const pts = { __p: { x: cx, y: cy, fixed: true } };
    const cats = ORDER.filter((t) => nodes.some((n) => n.type === t));
    nodes.forEach((n, i) => { const ci = cats.indexOf(n.type); const a = (ci / cats.length) * Math.PI * 2 + (i % 5) * 0.12; const r = n.type === 'clinician' ? 250 : 170 + (i % 3) * 40; pts[n.id] = { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), vx: 0, vy: 0 }; });
    const links = nodes.filter((n) => n.type !== 'clinician').map((n) => ['__p', n.id, n.type === 'diagnosis' ? 110 : 190]).concat(g.edges.filter((e) => ids.includes(e.from) && ids.includes(e.to)).map((e) => [e.from, e.to, 120]));
    const keys = Object.keys(pts);
    for (let it = 0; it < 320; it++) {
      const alpha = 1 - it / 320;
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
        const a = pts[keys[i]], b = pts[keys[j]]; let dx = a.x - b.x, dy = a.y - b.y; let d2 = dx * dx + dy * dy || 1; const d = Math.sqrt(d2);
        const f = Math.min(10, 5200 / d2) * alpha; dx /= d; dy /= d; if (!a.fixed) { a.x += dx * f; a.y += dy * f; } if (!b.fixed) { b.x -= dx * f; b.y -= dy * f; }
      }
      links.forEach(([s, t, L]) => { const a = pts[s], b = pts[t]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.sqrt(dx * dx + dy * dy) || 1; const k = ((d - L) / d) * 0.06 * alpha; if (!a.fixed) { a.x += dx * k; a.y += dy * k; } if (!b.fixed) { b.x -= dx * k; b.y -= dy * k; } });
      keys.forEach((k) => { const p = pts[k]; if (p.fixed) return; p.x += (cx - p.x) * 0.002; p.y += (cy - p.y) * 0.002; p.x = Math.max(50, Math.min(W - 50, p.x)); p.y = Math.max(30, Math.min(H - 30, p.y)); });
    }
    let stars = ''; for (let i = 0; i < 70; i++) { const x = (i * 97) % W, y = (i * 61 + (i * i) % 37) % H; stars += `<circle class="star" cx="${x}" cy="${y}" r="${(i % 3) * 0.5 + 0.4}" style="animation-delay:${(i % 7) * 0.4}s"/>`; }
    let svg = `<svg class="map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Constellation map"><defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="core"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="var(--accent)"/></radialGradient></defs>${stars}`;
    links.forEach(([s, t]) => { const a = pts[s], b = pts[t]; svg += `<line class="edge ${s === '__p' ? 'core' : 'care'}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`; });
    nodes.forEach((n) => { const p = pts[n.id]; const r = n.type === 'diagnosis' ? 10 : n.type === 'clinician' ? 5 : 7; svg += nodeG(n, p.x.toFixed(1), p.y.toFixed(1), r, { x: p.x.toFixed(1), y: (p.y + r + 13).toFixed(1) }); });
    svg += `<g class="node patient" data-act="nav" data-href="#passport"><circle class="dot" cx="${cx}" cy="${cy}" r="26" fill="url(#core)" filter="url(#glow)"/><text x="${cx}" y="${cy + 46}" text-anchor="middle">${esc(fam().child)}</text></g></svg>`;
    return svg;
  }

  /* ---------- Node detail sheet ---------- */
  function nodeSheet(id) {
    const g = graph(); const n = g.nodes[id]; if (!n) return toast('That fact is no longer on the map.');
    const f = fam(); const verified = n.verified || FS().verified.includes(n.id);
    let known = '';
    if (n.type === 'symptom' && I.SYMPTOM_INFO[n.code]) { const s = I.SYMPTOM_INFO[n.code]; known = `<p>${esc(s.text)}</p><p class="muted small"><b>Who usually helps:</b> ${esc(s.who)}</p>${s.urgent ? `<div class="urgent">${ic('alert')} ${esc(s.urgent)}</div>` : ''}<p class="cite">Source: ${esc(I.SYMPTOM_SOURCE)}</p>`; }
    if (n.type === 'diagnosis') { const c = I.CONDITIONS.find((x) => x.code === n.code); if (c) known = `<p>${esc(c.overview)}</p><p class="cite">Source: ${esc(c.source)}</p>`; }
    if (n.type === 'trial') { const t = I.TRIALS.find((x) => x.id === n.code); if (t) known = `<p><b>${esc(t.title)}</b><br>${esc(t.phase)} · ${esc(t.sponsor)} · registry status: ${esc(FS().paused && t.id === 'DEMO-0001' ? 'Suspended' : t.status)}</p>${t.hasPlan ? '<p><a class="link" href="#trials" data-act="close">See the Continuity Plan</a></p>' : ''}<p class="cite">Source: trial registry (illustrative ID ${esc(t.id)})</p>`; }
    if (n.type === 'referral') { const a = f.appointments.find((x) => x.service === n.label); known = a ? `<p>${ic('check')} Appointment on file: <b>${fd(a.date)}</b>, ${esc(a.where)}.</p>` : `<p class="muted">No appointment on file yet.</p>`; }
    if (n.type === 'clinician') { const ofs = g.edges.filter((e) => e.from === n.id).map((e) => g.nodes[e.to]).filter(Boolean); known = `<p>${esc(n.plain)}<br><span class="muted">${esc(n.code)}</span></p><p class="small">Noted ${ofs.length} facts: ${ofs.map((x) => esc(short(x))).join(', ')}</p>`; }
    const comm = n.type === 'symptom' ? I.communityFor(g, n.code) : n.type === 'diagnosis' ? I.communityFor(g).slice(0, 1) : [];
    const sources = n.sources.map((s) => {
      const doc = s.doc ? g.docById[s.doc] : null;
      let quote = esc(s.sentence);
      if (doc && s.start != null) { const term = doc.text.slice(s.start, s.end); quote = esc(s.sentence).replace(esc(term), `<mark class="hl t-${n.type}">${esc(term)}</mark>`); }
      return `<li class="src"><div class="src-head">${ic(doc ? 'file' : 'pen')}<div><b>${doc ? esc(doc.title.replace(' (new)', '')) : 'Family note'}</b><span>${doc ? esc(doc.author) + ' · ' + fd(doc.date) : esc(s.by)}</span></div>${doc ? `<button class="link" data-act="doc" data-id="${doc.id}">Open</button>` : ''}</div>
        <blockquote>${quote}</blockquote>${s.conf < 1 ? `<div class="src-foot"><span>Found by ${esc(s.by)}</span>${conf(s.conf)}</div>` : ''}</li>`;
    }).join('');
    sheet(`<div class="detail">
      <div class="detail-head">${chip(n.type)} ${statusPill(n.status)}${FS().paused && n.code === 'DEMO-0001' ? statusPill('study suspended') : ''}</div>
      <h2>${esc(n.label)}</h2>
      ${n.plain && n.plain !== n.label && n.type !== 'clinician' && n.type !== 'note' ? `<p class="plain-line">In plain words: ${esc(n.plain)}${n.dose ? ' · ' + esc(n.dose) : ''}</p>` : ''}
      ${n.type === 'note' ? `<p class="plain-line">${esc(n.plain)}</p>` : ''}
      <p class="muted small">${n.code && !/service|family/.test(n.code) && n.type !== 'clinician' ? `<code>${esc(n.code)}</code> · ` : ''}First noted ${fd(n.date)}${n.updated !== n.date ? ' · updated ' + fd(n.updated) : ''} · ${verified ? `<span class="ok">${ic('check')} checked</span>` : `<button class="link" data-act="verify" data-id="${esc(n.id)}">Mark as checked</button>`}</p>
      <h3>Where this came from <span class="count">${n.sources.length}</span></h3><ul class="sources">${sources}</ul>
      ${known ? `<h3>What's known</h3><div class="known">${known}</div>` : ''}
      ${comm.length ? `<h3>Families like us</h3>${comm.map(commCard).join('')}` : ''}
      ${n.type !== 'clinician' ? `<h3>Who can see this</h3><div class="scopes">${Object.entries(I.SCOPES).map(([k, v]) => `<button class="scope ${n.scopes.includes(k) ? 'on' : ''}" data-act="scope" data-id="${esc(n.id)}" data-scope="${k}">${n.scopes.includes(k) ? ic('check') : ic('lock')} ${v}</button>`).join('')}</div>
      <p class="muted small">Private by default. You choose per fact and per purpose, and can change it any time.</p>
      <div class="danger-zone"><button class="btn sm danger" data-act="delete" data-id="${esc(n.id)}">${ic('trash')} Delete this fact</button><span class="muted small">Removes the fact and its links everywhere.</span></div>` : ''}
    </div>`);
  }
  function commCard(c) {
    if (c.n < I.K_MIN) return `<div class="comm hidden-k">${ic('lock')} <div><b>${esc(c.headline)}</b><p>Fewer than ${I.K_MIN} families have shared this yet, so it is hidden to protect privacy.</p></div></div>`;
    return `<div class="comm"><div class="comm-n"><b>${c.n}</b><span>families</span></div><div><b>${esc(c.headline)}</b><ul>${c.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><p class="comm-label">${ic('users')} ${esc(I.COMMUNITY_LABEL)} · age ${esc(c.ageBand)} · groups of ${I.K_MIN}+ only</p></div></div>`;
  }

  /* ---------- Explore ---------- */
  let ASK = [];
  function explore() {
    const g = graph(); const f = fam(); const conds = I.conditionCodes(g); const fs = FS(); fs.requests = fs.requests || {};
    const condObjs = conds.map((c) => I.CONDITIONS.find((x) => x.code === c)).filter(Boolean);
    const sugg = [`Who is ${f.child}'s care coordinator?`, `What tests has ${f.child} had?`, 'What helps with sleep?', `Any new research for ${f.child}?`, 'Which trials are recruiting?'];
    const askLog = ASK.map((t) => `<li class="ask-q">${esc(t.q)}</li><li class="ask-a ${t.a.found ? '' : 'none'}">${t.a.lines.map((l) => `<p>${esc(l.text)}${l.cite ? `<span class="cite-chip">${ic('file')} ${esc(l.cite)}</span>` : ''}${l.link ? ` <button class="link" data-act="askshow" data-id="${esc(l.link)}">Show on map</button>` : ''}</p>`).join('')}</li>`).join('');
    const fams = I.FAMILY_DIRECTORY.filter((d) => conds.includes(d.cond));
    const famRow = (d) => {
      const st = d.mentor ? (fs.mentor === 'matched' ? 'matched' : fs.mentor) : fs.requests[d.id] || 'none';
      const act = st === 'matched' ? `<a class="btn sm ghost" href="#chats">${ic('chat')} Open chat</a>` : st === 'requested' ? `<span class="pending-tag">Waiting for their yes</span><button class="link" data-act="${d.mentor ? 'mentoryes' : 'famyes'}" data-id="${d.id}">Demo: they say yes</button>` : `<button class="btn sm primary" data-act="${d.mentor ? 'mentor' : 'famreq'}" data-id="${d.id}">${ic('users')} Request a chat</button>`;
      return `<li class="person"><span class="p-av">${esc(d.who.replace('Family ', '').replace('.', ''))}</span><div class="p-main"><b>${esc(d.who)}</b> <span class="muted">${esc(d.child)}</span><p>${esc(d.detail)}</p><div class="p-tags">${d.matchedOn.map((m) => `<span>${esc(m)}</span>`).join('')}</div></div><div class="p-act">${act}</div></li>`;
    };
    const lead = I.COORDINATORS.find((c) => c.name === f.careLead);
    const coords = I.COORDINATORS.filter((c) => c.name !== f.careLead && c.conds.some((x) => conds.includes(x)));
    const cohorts = I.communityFor(g);
    const tips = cohorts.flatMap((c) => ((I.COHORT_FACETS[c.id] || {}).helped || []).map((t) => ({ t, c })));
    return `${pageHead('Explore', `Ask about ${esc(f.child)}'s care, find families to talk to, and reach the people who coordinate it.`)}
      <section class="card ask" aria-labelledby="ask-h">
        <h2 id="ask-h">${ic('spark')} Ask about ${esc(f.child)}'s care</h2>
        <p class="ask-note">Answers come only from ${esc(f.child)}'s knowledge graph and trusted sources, and show where each line came from. If it isn't there, it says so instead of guessing.</p>
        ${ASK.length ? `<ol class="ask-log" aria-live="polite">${askLog}</ol>` : ''}
        <div class="ask-chips">${sugg.map((q) => `<button data-act="ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <div class="ask-row"><label class="sr-only" for="ask-q">Your question</label><input id="ask-q" type="text" placeholder="Ask a question about ${esc(f.child)}'s care" autocomplete="off"><button class="btn primary" data-act="ask">Ask</button></div>
        <p class="small muted">Demo: retrieval over the indexed graph in your browser. Pilot: an AI model writes the wording, limited to the same retrieved facts. Information, never a diagnosis.</p>
      </section>

      ${researchBlock(g, f, fs)}

      <section class="block"><div class="block-head"><h2>Care coordinators</h2></div>
        ${lead ? `<div class="card coord-main"><span class="p-av lead">${ic('shield')}</span><div class="p-main"><b>${esc(lead.name)}</b><span class="tag-lead">${esc(f.child)}'s care coordinator</span><p>${esc(lead.role)} · ${esc(lead.org)}</p><p class="muted small">${esc(lead.hours)}</p></div>
          <div class="coord-acts"><button class="btn notify" data-act="notify">${ic('alert')} Notify care coordinator</button><button class="btn ghost" data-act="coordmsg">Message</button></div></div>` : ''}
        <ul class="people">${coords.map((c) => `<li class="person"><span class="p-av">${esc(c.name.split(' ').map((w) => w[0]).join('').slice(0, 2))}</span><div class="p-main"><b>${esc(c.name)}</b><p>${esc(c.role)} · ${esc(c.org)}</p><p class="muted small">${esc(c.hours)}</p></div><div class="p-act"><button class="btn sm ghost" data-act="coordmsg">Contact</button></div></li>`).join('')}</ul>
      </section>

      <section class="block"><div class="block-head"><h2>Families you can talk to</h2><span class="count">${fams.length}</span></div>
        <p class="muted">Families who chose to be found. You both stay anonymous until you both say yes.</p>
        <ul class="people">${fams.map(famRow).join('')}</ul>
      </section>

      <section class="block"><div class="block-head"><h2>Tips from families</h2></div>
        <ul class="tips">${tips.map(({ t, c }) => `<li><b>${esc(t)}</b><span>${c.n} families · ${esc(c.headline.replace(/^\d+ families logged /, '').toLowerCase())}</span></li>`).join('') || '<li>No tips yet for this group.</li>'}</ul>
        <p class="badge-warn">${esc(I.COMMUNITY_LABEL)}</p>
      </section>

      <details class="block library"><summary><h2>Library: ${esc(condObjs.map((c) => c.name).join(', '))}</h2></summary>
        ${condObjs.map((c) => `<article class="card answer"><h3>${esc(c.name)}</h3><p>${esc(c.overview)}</p><h4>The usual path</h4><ol class="pathway">${c.pathway.map((p) => `<li>${esc(p)}</li>`).join('')}</ol><p class="cite">Source: ${esc(c.source)}</p></article>`).join('')}
        <div class="cond-chips">${I.CONDITIONS.map((c) => `<button class="cond-chip" data-act="cond" data-code="${c.code}"><code>${esc(c.code)}</code>${esc(c.name)}</button>`).join('')}</div>
      </details>
      <p class="guardrail">${ic('shield')} Ithacare gives information, never a diagnosis. Talk to ${esc(f.child)}'s care team about anything here.</p>`;
  }


  const rqs = () => (FS().rq || []).map((id) => (I.RESEARCH.find((a) => a.id === id) || {}).ask).filter(Boolean);
  function researchBlock(g, f, fs) {
    const rs = I.researchFor(g); fs.rq = fs.rq || []; fs.rsent = fs.rsent || {};
    const nNew = rs.filter((r) => r.fresh).length;
    const card = ({ a, rel, on, fresh }) => `<li class="paper">
        <div class="paper-top"><span class="paper-date">${esc(I.fmtDate(a.date))}</span>${fresh ? '<span class="paper-new">New</span>' : ''}<span class="paper-design">${esc(a.design)}</span></div>
        <h3>${esc(a.title)}</h3>
        <p class="paper-src">${esc(a.journal)}</p>
        <div class="paper-sum"><span class="paper-k">${ic('spark')} AI summary</span><p>${esc(a.summary)}</p></div>
        <div class="paper-rel"><span class="paper-k">How this relates to ${esc(f.child)}</span>
          <ul>${rel.map((r) => `<li><p>${esc(r.text)}</p><span class="cite-chip">${ic('file')} ${esc(r.cite)}</span>${r.id ? ` <button class="link" data-act="askshow" data-id="${esc(r.id)}">Show on map</button>` : ''}</li>`).join('')}</ul></div>
        <details class="paper-more"><summary>What the study found</summary><ul>${a.findings.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
        <div class="paper-ask"><span class="paper-k">A question you could ask</span><p>${esc(a.ask)}</p></div>
        <div class="paper-acts">${fs.rq.includes(a.id) ? `<span class="done">${ic('check')} Saved to questions for the care team</span>` : `<button class="btn sm ghost" data-act="rsq" data-id="${a.id}">Save the question</button>`}
          ${fs.rsent[a.id] ? `<span class="done">${ic('check')} Sent to ${esc(f.careLead)} · ${esc(I.fmtDate(fs.rsent[a.id]))}</span>` : `<button class="btn sm primary" data-act="rsend" data-id="${a.id}">${ic('send')} Send to ${esc(f.careLead)}</button>`}</div>
        <p class="paper-on">Matched on ${on.map((o) => `<span>${esc(o)}</span>`).join('')}</p>
      </li>`;
    return `<section class="block research" aria-labelledby="rs-h"><div class="block-head"><h2 id="rs-h">New research for ${esc(f.child)}</h2>${nNew ? `<span class="count">${nNew} new</span>` : ''}</div>
        <p class="muted">Papers published recently that match ${esc(f.child)}'s knowledge graph. Each one says which facts on the map it relates to, so you can see why it is here.</p>
        ${rs.length ? `<ul class="papers">${rs.slice(0, 2).map(card).join('')}</ul>${rs.length > 2 ? `<details class="papers-more"><summary>Show ${rs.length - 2} more ${rs.length - 2 === 1 ? 'paper' : 'papers'}</summary><ul class="papers">${rs.slice(2).map(card).join('')}</ul></details>` : ''}` : `<p class="empty">Nothing new matches ${esc(f.child)}'s map yet. We check every week.</p>`}
        <p class="small muted">Demo: fictional articles, with summaries written in advance. Pilot: new papers from PubMed and Europe PMC each week, summarised by an AI model from the abstract only, and linked only to facts already on the map. Research is not advice for ${esc(f.child)}: talk to the care team before changing anything.</p>
      </section>`;
  }

  /* ---------- Passport ---------- */
  function circle() { const fs = FS(); if (!fs.circle) fs.circle = JSON.parse(JSON.stringify(fam().circle)); return fs.circle; }
  function passport() {
    const g = graph(); const f = fam(); const dx = I.diagnoses(g); const meds = I.list(g, 'medicine').filter((n) => n.status !== 'stopped');
    const cats = ['diagnosis', 'symptom', 'test', 'medicine', 'referral', 'trial', 'note'];
    return `${pageHead('Passport', `${esc(f.child)}'s lifelong summary. Owned by your family.`, `<span class="sync">${ic('nhs')} Synced with your NHS passport ${planned()}</span>`)}
      <section class="card id-card">
        <div class="id-av">${esc(f.initials)}</div>
        <div class="id-main"><h2>${esc(f.child)} ${esc(f.surname)}</h2><p>Born ${fd(f.dob)} · age ${f.age}</p><p class="small muted">NHS no. ${esc(f.nhs)} · GP: ${esc(f.gp)}</p></div>
        <div class="id-lead"><span class="kicker">Care lead</span><b>${esc(f.careLead)}</b></div>
      </section>
      <div class="grid-2">
        <section class="card"><h2 class="h-sm">Diagnosis</h2>${dx.length ? dx.map((n) => `<p><button class="link strong" data-act="node" data-id="${esc(n.id)}">${esc(n.label)}</button><br><span class="small muted"><code>${esc(n.code)}</code> · confirmed ${fd(n.date)}</span></p>`).join('') : `<p><b>No diagnosis yet.</b> That's OK: support is based on needs, not labels.</p><p class="small muted">Genome result pending. See <a href="#explore">Explore</a> for what usually happens next.</p>`}</section>
        <section class="card"><h2 class="h-sm">Medicines</h2>${meds.length ? `<ul class="kv">${meds.map((n) => `<li><button class="link" data-act="node" data-id="${esc(n.id)}">${esc(n.label)}</button><span>${esc(n.dose || n.status)}</span></li>`).join('')}</ul>` : '<p class="muted">None recorded.</p>'}<p class="small muted">Allergies: ${esc(f.allergies)}</p></section>
      </div>
      <section class="card emergency"><h2 class="h-sm">${ic('alert')} Emergency information</h2><p>${esc(f.emergency)}</p></section>
      <div class="grid-2">
        <section class="card"><h2 class="h-sm">Communication and access needs</h2><p>${esc(f.communication)}</p></section>
        <section class="card"><h2 class="h-sm">Care plan</h2><p>${esc(f.carePlan)}</p></section>
      </div>
      <section class="card"><h2 class="h-sm">Care team</h2><ul class="team">${careTeam(g).map((n) => `<li><button class="link" data-act="node" data-id="${esc(n.id)}"><b>${esc(n.label)}</b></button><span>${esc(n.plain)} · ${esc(n.code)}</span></li>`).join('')}</ul></section>

      <section class="card circle">
        <div class="block-head"><h2>${ic('users')} Care Circle</h2></div>
        <p class="muted small">Share specific kinds of facts, not the whole record. Tap to switch on or off. Every change is logged.</p>
        <div class="circle-table" role="table">
          <div class="ct-row ct-head" role="row"><span></span>${cats.map((c) => `<span class="t-${c}" title="${I.TYPES[c].plural}"><i></i>${{ diagnosis: 'Diag.', symptom: 'Sympt.', test: 'Tests', medicine: 'Meds', referral: 'Refs', trial: 'Trials', note: 'Notes' }[c]}</span>`).join('')}</div>
          ${circle().map((m) => `<div class="ct-row" role="row"><span class="ct-who"><b>${esc(m.name)}</b><small>${esc(m.role)}</small></span>${cats.map((c) => `<button class="ct-cell ${m.cats.includes(c) ? 'on' : ''}" data-act="circle" data-m="${m.id}" data-c="${c}" aria-label="${esc(m.name)}: ${I.TYPES[c].plural} ${m.cats.includes(c) ? 'shared' : 'not shared'}">${m.cats.includes(c) ? ic('check') : ''}</button>`).join('')}</div>`).join('')}
        </div>
      </section>

      <section class="block">
        <div class="block-head"><h2>Share and export</h2></div>
        <div class="grid-2">
          <a class="card action-card" href="#summary">${ic('file')}<div><b>Specialist summary</b><span>One page plus timeline, for a new specialist. PDF or secure link.</span></div>${ic('arrow')}</a>
          <a class="card action-card" href="#carelead">${ic('users')}<div><b>Quarterly care lead summary</b><span>What ${esc(f.careLead)} receives, with exception flags.</span></div>${ic('arrow')}</a>
        </div>
      </section>
      <section class="card"><h2 class="h-sm">Letters and documents</h2><ul class="docs">${g.docs.slice().reverse().map((d) => `<li><button class="link" data-act="doc" data-id="${d.id}">${ic('file')} ${esc(d.title.replace(' (new)', ''))}</button><span>${fd(d.date)} · ${esc(d.author)}</span></li>`).join('')}</ul></section>
      <section class="card"><h2 class="h-sm">${ic('shield')} Activity log</h2>${FS().audit.length ? `<ul class="audit">${FS().audit.slice(0, 8).map((a) => `<li><span>${new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>${esc(a.text)}</li>`).join('')}</ul>` : '<p class="muted small">Nothing yet. Uploads, sharing changes, exports and deletions appear here.</p>'}
        <p class="muted small">Private by default. Stored encrypted and separately from the public and community graphs (planned). Deleting a fact removes it and its links.</p></section>`;
  }

  /* ---------- Specialist summary ---------- */
  function summary() {
    const g = graph(); const f = fam(); const dx = I.diagnoses(g);
    const meds = I.list(g, 'medicine'); const tests = I.list(g, 'test'); const gaps = I.gaps(g).filter((x) => x.level === 'high');
    const latest = g.docs[g.docs.length - 1]; const qs = I.summarise(latest, docFacts(latest), f, g).questions.concat(FS().asked.map((t) => 'Could ' + f.child + ' be considered for the ' + t + ' study?')).concat(rqs());
    const facts = Object.values(g.nodes).filter((n) => n.type !== 'clinician').sort((a, b) => b.date.localeCompare(a.date));
    const comm = I.communityFor(g).filter((c) => c.n >= I.K_MIN).slice(0, 2);
    return `<div class="toolbar no-print"><a class="btn ghost sm" href="#passport">${ic('back')} Passport</a><div class="row"><button class="btn sm ghost" data-act="planned" data-what="link">${ic('link')} Secure link</button><button class="btn sm primary" data-act="print">${ic('print')} Print / PDF</button></div></div>
      <article class="paper">
        <header class="paper-head"><div><h1>${esc(f.child)} ${esc(f.surname)}</h1><p class="paper-sub">Specialist summary, prepared by the family with Ithacare</p><p>DOB ${fd(f.dob)} (age ${f.age}) · NHS no. ${esc(f.nhs)} · GP ${esc(f.gp)}</p></div><div class="paper-meta">Generated ${fd(I.TODAY)}<br>From ${g.docs.length} letters and ${I.list(g, 'note').length} family notes</div></header>
        <div class="paper-grid">
          <section><h2>Diagnosis</h2>${dx.length ? dx.map((n) => `<p><b>${esc(n.label)}</b> <code>${esc(n.code)}</code><br><small>Confirmed ${fd(n.date)} · ${esc(g.docById[n.sources[0].doc].author)}</small></p>`).join('') : '<p><b>Undiagnosed.</b> Under investigation (genome sequencing pending).</p>'}
            <h2>Medicines</h2><ul>${meds.map((n) => `<li>${esc(n.label)}${n.dose ? ' ' + esc(n.dose) : ''} <small>(${esc(n.status)} ${fd(n.date)})</small></li>`).join('') || '<li>None</li>'}</ul>
            <h2>Allergies</h2><p>${esc(f.allergies)}</p></section>
          <section><h2>Care team</h2><ul>${careTeam(g).map((n) => `<li><b>${esc(n.label)}</b>, ${esc(n.plain)}</li>`).join('')}</ul>
            <h2>Key results</h2><ul>${tests.map((n) => `<li>${esc(n.label)}: <i>${esc(n.status)}</i> <small>(${fd(n.updated)})</small></li>`).join('')}</ul></section>
        </div>
        <section><h2>Open items</h2><ul>${gaps.map((x) => `<li><b>${esc(x.title)}.</b> ${esc(x.detail)}</li>`).join('') || '<li>None</li>'}</ul></section>
        <div class="paper-grid">
          <section><h2>Family priorities</h2><ol>${f.priorities.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></section>
          <section><h2>Questions from the family</h2><ol>${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></section>
        </div>
        <section><h2>What's been tried</h2><ul>${meds.map((n) => `<li>${esc(n.label)} (from ${fd(n.date)})</li>`).join('')}${I.list(g, 'note').map((n) => `<li>${esc(n.plain)} <small>(family note, ${fd(n.date)})</small></li>`).join('')}</ul></section>
        <section><h2>Timeline</h2><table class="timeline"><thead><tr><th>Date</th><th>Fact</th><th>Status</th><th>Source</th></tr></thead><tbody>
          ${facts.map((n) => { const d0 = n.sources[0].doc ? g.docById[n.sources[0].doc] : null; return `<tr><td>${fd(n.date)}</td><td><span class="dot-s t-${n.type}"></span>${esc(n.label)}${n.code && /^(HP|ORPHA)/.test(n.code) ? ` <code>${esc(n.code)}</code>` : ''}</td><td>${esc(n.status)}</td><td>${d0 ? esc(d0.author) + ', ' + fd(d0.date) : 'Family note'}</td></tr>`; }).join('')}
        </tbody></table></section>
        ${comm.length ? `<section class="paper-comm"><h2>Community insights <span class="badge-warn">${esc(I.COMMUNITY_LABEL)}</span></h2><ul>${comm.map((c) => `<li><b>${esc(c.headline)}.</b> ${c.points.map(esc).join('. ')}.</li>`).join('')}</ul></section>` : ''}
        <footer class="paper-foot">Information, not diagnosis. Each fact links to its source letter. Illustrative demo data.</footer>
      </article>`;
  }

  /* ---------- Care lead quarterly ---------- */
  function carelead() {
    const g = graph(); const f = fam(); const lead = circle().find((m) => m.name === f.careLead) || circle()[0];
    const since = new Date(new Date(I.TODAY + 'T12:00:00').getTime() - 92 * 86400000).toISOString().slice(0, 10);
    const allowed = (n) => lead.cats.includes(n.type);
    const changed = Object.values(g.nodes).filter((n) => n.type !== 'clinician' && allowed(n) && (n.date >= since || n.updated >= since)).sort((a, b) => b.updated.localeCompare(a.updated));
    const gaps = I.gaps(g).filter((x) => x.level !== 'watch');
    const hidden = ['diagnosis', 'symptom', 'test', 'medicine', 'referral', 'trial', 'note'].filter((c) => !lead.cats.includes(c));
    return `<div class="toolbar no-print"><a class="btn ghost sm" href="#passport">${ic('back')} Passport</a><button class="btn sm primary" data-act="sendlead">${ic('arrow')} Send now ${planned('Demo')}</button></div>
      <article class="paper">
        <header class="paper-head"><div><h1>${esc(f.child)} ${esc(f.surname)}</h1><p class="paper-sub">Quarterly summary, ${I.fmtDate(since, { month: 'short', year: 'numeric' })} to ${I.fmtDate(I.TODAY, { month: 'short', year: 'numeric' })}</p><p>For ${esc(lead.name)}, ${esc(lead.role)} · next scheduled send 1 Jan 2027</p></div><div class="paper-meta">${ic('shield')} Shared with consent<br>${hidden.length ? 'Not shared: ' + hidden.map((c) => I.TYPES[c].plural.toLowerCase()).join(', ') : 'All categories shared'}</div></header>
        <section class="exceptions"><h2>${ic('alert')} Exception flags</h2><p class="small muted">Sent straight away between summaries.</p><ul>${gaps.map((x) => `<li class="flag-${x.level}"><b>${esc(x.title)}</b>: ${esc(x.detail)}</li>`).join('') || '<li>None this quarter.</li>'}</ul></section>
        <section><h2>What changed this quarter</h2><ul>${changed.map((n) => `<li><span class="dot-s t-${n.type}"></span><b>${esc(n.label)}</b> · ${esc(n.status)} <small>(${fd(n.updated)})</small></li>`).join('') || '<li>No changes.</li>'}</ul></section>
        <div class="paper-grid"><section><h2>Coming up</h2><ul>${f.appointments.map((a) => `<li>${fd(a.date)}: ${esc(a.label)}</li>`).join('')}</ul></section>
        <section><h2>Trials</h2><ul>${I.enrolled(g).map((t) => `<li>${esc(t.short)}: ${FS().paused && t.id === 'DEMO-0001' ? '<b>suspended</b>, handover in progress' : 'active'}</li>`).join('') || '<li>Not in a trial</li>'}</ul></section></div>
        <section><h2>Family priorities</h2><ol>${f.priorities.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></section>
        <footer class="paper-foot">Generated by Ithacare from family-held records. Illustrative demo data.</footer>
      </article>`;
  }

  /* ---------- Trials ---------- */
  function trialCard(t, mode) {
    const plan = I.CONTINUITY[t.id]; const paused = t.status === 'Suspended';
    return `<article class="card trial ${mode} ${paused ? 'is-paused' : ''}">
      <div class="trial-top"><h3>${esc(t.short)}: ${esc(t.title)}</h3>${statusPill(t.status)}</div>
      <p class="small muted">${esc(t.phase)} · <code>${esc(t.id)}</code> · ${esc(t.sponsor)} · ${esc(t.site)}</p>
      ${t.reasons && t.reasons.length && mode !== 'other' ? `<div class="reasons">${mode === 'possible' ? '<span>Matches on:</span>' : ''}${t.reasons.map((r) => `<span class="reason">${esc(r)}</span>`).join('')}</div>` : ''}
      ${mode === 'enrolled' && plan ? `<details class="plan" ${paused ? 'open' : ''}><summary>${ic('shield')} Continuity Plan <span class="tag new">Attached from day one</span></summary>
        <dl><dt>Who to call</dt><dd>${esc(plan.contact.name)}, ${esc(plan.contact.role)} · ${esc(plan.contact.phone)}</dd><dt>Where the data is</dt><dd>${esc(plan.data)}</dd><dt>Next options</dt><dd><ul>${plan.options.map((o) => `<li>${esc(o)}</li>`).join('')}</ul></dd><dt>Follow-up</dt><dd>${esc(plan.followUp)}</dd><dt>Agreed by</dt><dd>${esc(plan.owner)}</dd></dl></details>` : ''}
      ${mode === 'possible' ? `<div class="row">${FS().asked.includes(t.short) ? `<span class="done">${ic('check')} Added to questions for your specialist</span>` : `<button class="btn sm" data-act="asktrial" data-id="${esc(t.short)}">Ask my specialist about this</button>`}${t.hasPlan ? `<span class="tag">${ic('shield')} Has a Continuity Plan</span>` : '<span class="tag warn">No Continuity Plan yet</span>'}</div>` : ''}
    </article>`;
  }
  function trials() {
    const g = graph(); const f = fam(); const m = I.matchTrials(g); const fs = FS();
    return `${pageHead('Trials', 'Possible studies to discuss with your specialist, and a plan for if one ends.')}
      ${fs.paused ? `<a class="alert-banner" href="#watch">${ic('alert')}<div><b>HALO-3A has been paused by its sponsor.</b><span>Your plan B is ready. Your care lead already knows.</span></div>${ic('arrow')}</a>` : ''}
      <section class="block">
        <div class="block-head"><h2>${esc(f.child)}'s trials</h2></div>
        ${m.enrolled.length ? m.enrolled.map((t) => trialCard(t, 'enrolled')).join('') : `<div class="empty">${esc(f.child)} is not in a trial. When a study is joined, its Continuity Plan attaches here from day one.</div>`}
      </section>
      <section class="card watch-card">
        <div class="block-head"><h2>${ic('radar')} Programme Watch</h2>${statusPill(fs.paused ? 'alert' : m.enrolled.length ? 'all quiet' : 'nothing to watch')}</div>
        <p class="small">Checks trial registry status, company filings and sponsor news every day. If something changes, the care lead and charity hear first, then you get a calm message and your plan B.</p>
        ${m.enrolled.length ? `<div class="row"><button class="btn sm ${fs.paused ? 'ghost' : 'danger'}" data-act="${fs.paused ? 'unpause' : 'pause'}">${fs.paused ? 'Undo simulation' : 'Demo: simulate trial paused'}</button><a class="btn sm ghost" href="#watch">Open Programme Watch</a></div>` : ''}
      </section>
      <section class="block">
        <div class="block-head"><h2>Possible trials to discuss</h2><span class="count">${m.possible.length}</span></div>
        <p class="disclaimer">${ic('shield')} Matched on broad details only (condition, age, genetics). This is not a statement of eligibility. Only ${esc(f.child)}'s specialist can confirm.</p>
        ${m.possible.map((t) => trialCard(t, 'possible')).join('') || '<div class="empty">No recruiting studies match right now. We will tell you if that changes.</div>'}
      </section>
      <section class="card pack-cta">
        <div><h2>${ic('file')} Trial-Ready Pack</h2><p>Choose what to share, with whom and for how long. Creates a structured file (GA4GH Phenopacket format) from ${esc(f.child)}'s map.</p></div>
        <div class="row"><a class="btn primary" href="#pack">Create a pack</a><button class="btn ghost" data-act="planned" data-what="lifearc">Send to LifeArc portal ${planned()}</button></div>
        ${fs.packs.length ? `<p class="small muted">${fs.packs.length} pack${fs.packs.length > 1 ? 's' : ''} shared. Latest: ${esc(fs.packs[0].trial)} · ${esc(fs.packs[0].sections.join(', '))} · until ${esc(fs.packs[0].expiry)}. <button class="link" data-act="revoke">Withdraw consent</button></p>` : ''}
      </section>
      <details class="more"><summary>Other studies in the public graph (${m.other.length})</summary>${m.other.map((t) => trialCard(t, 'other')).join('')}<p class="small muted">Pilot: live data from ClinicalTrials.gov and ISRCTN. Find more on Be Part of Research (NIHR).</p></details>`;
  }

  /* ---------- Trial-Ready Pack ---------- */
  const PACK_SECTIONS = [['diagnosis', 'Diagnosis'], ['symptom', 'Symptoms (HPO-coded)'], ['test', 'Tests and results'], ['medicine', 'Medicines'], ['genetics', 'Genetic findings'], ['note', 'Family notes']];
  function pack() {
    const g = graph(); const f = fam(); const m = I.matchTrials(g); const options = m.enrolled.concat(m.possible);
    if (!P) P = { step: 1, trial: options[0] && options[0].id, sections: ['diagnosis', 'symptom', 'test', 'medicine', 'genetics'], expiry: 'Until the study ends', agree: false };
    const t = I.TRIALS.find((x) => x.id === P.trial);
    const steps = ['Recipient', 'What to share', 'Consent', 'Ready'];
    const count = (s) => (s === 'genetics' ? f.genes.length : I.list(g, s).filter((n) => n.scopes.includes('trial')).length);
    let body = '';
    if (P.step === 1) body = `<h2>Who is this for?</h2>${options.length ? options.map((o) => `<label class="radio-card ${P.trial === o.id ? 'on' : ''}"><input type="radio" name="tr" ${P.trial === o.id ? 'checked' : ''} data-act="packtrial" data-id="${o.id}"><div><b>${esc(o.short)} study team</b><span>${esc(o.site)}</span></div></label>`).join('') : '<div class="empty">No matching studies yet.</div>'}
      <label class="radio-card disabled"><input type="radio" disabled><div><b>LifeArc rare disease trials portal</b><span>Pre-screening for many studies at once ${planned()}</span></div></label>`;
    if (P.step === 2) body = `<h2>What to share</h2><p class="muted small">Only facts you've allowed for trial use are included. Change this per fact on the map.</p>${PACK_SECTIONS.map(([k, l]) => `<label class="check-row"><input type="checkbox" ${P.sections.includes(k) ? 'checked' : ''} data-act="packsec" data-k="${k}"><span>${l}</span><span class="count">${count(k)}</span></label>`).join('')}`;
    if (P.step === 3) body = `<h2>Consent</h2><dl class="consent"><dt>Recipient</dt><dd>${esc(t ? t.short + ' study team, ' + t.site : '—')}</dd><dt>Purpose</dt><dd>Checking whether ${esc(f.child)} might be suitable for this study. The study team makes that decision, not Ithacare.</dd><dt>How long</dt><dd><select data-change="packexp">${['Until the study ends', '6 months', '12 months'].map((x) => `<option ${P.expiry === x ? 'selected' : ''}>${x}</option>`).join('')}</select></dd><dt>Your rights</dt><dd>You can withdraw at any time. They receive a copy; withdrawal stops further sharing.</dd></dl>
      <label class="check-row"><input type="checkbox" ${P.agree ? 'checked' : ''} data-act="packagree"><span>As ${esc(f.child)}'s ${f.age < 16 ? 'parent or carer' : ''} I agree to share the selected information for this purpose.</span></label>`;
    if (P.step === 4) { const json = I.buildPack(g, P.sections, t); P.json = json; body = `<div class="ok-box">${ic('check')} Pack created and consent recorded.</div><p class="small muted">${json.phenotypicFeatures.length} phenotypic features · ${json.diseases.length} diagnoses · ${json.measurements.length} tests · ${json.medicalActions.length} medicines</p><pre class="json">${esc(JSON.stringify(json, null, 2))}</pre><div class="row"><button class="btn primary" data-act="downloadpack">${ic('download')} Download pack</button><button class="btn ghost" data-act="copypack">Copy</button><button class="btn ghost" data-act="planned" data-what="lifearc">Send to LifeArc ${planned()}</button></div>`; }
    return `${pageHead('Trial-Ready Pack', 'A consented, structured export from the map.', `<a class="btn ghost sm" href="#trials">${ic('back')} Trials</a>`)}
      <ol class="stepper">${steps.map((s, i) => `<li class="${i + 1 < P.step ? 'done' : i + 1 === P.step ? 'cur' : ''}"><span>${i + 1 < P.step ? ic('check') : i + 1}</span>${s}</li>`).join('')}</ol>
      <section class="card pack-body">${body}</section>
      ${P.step < 4 ? `<div class="row between">${P.step > 1 ? '<button class="btn ghost" data-act="packback">Back</button>' : '<span></span>'}<button class="btn primary" data-act="packnext" ${(P.step === 1 && !P.trial) || (P.step === 2 && !P.sections.length) || (P.step === 3 && !P.agree) ? 'disabled' : ''}>${P.step === 3 ? 'Create pack' : 'Next'}</button></div>` : `<div class="row center"><button class="link" data-act="packreset">Start another pack</button></div>`}`;
  }

  /* ---------- Programme Watch handover ---------- */
  function watch() {
    const g = graph(); const f = fam(); const en = I.enrolled(g); const fs = FS();
    if (!en.length) return `${pageHead('Programme Watch', '')}<div class="empty">${esc(f.child)} isn't in a trial, so there's nothing to watch yet.</div><div class="row center"><a class="btn ghost" href="#trials">Back to trials</a></div>`;
    const t = en[0]; const plan = I.CONTINUITY[t.id];
    if (!fs.paused) return `${pageHead('Programme Watch', 'Daily checks so a family never finds out last.', `<a class="btn ghost sm" href="#trials">${ic('back')} Trials</a>`)}
      <section class="card watch-card big"><div class="radar-anim">${ic('radar')}</div><h2>All quiet</h2><p>Watching ${esc(t.short)} (${esc(t.id)}). Last checked today, 06:00.</p>
      <ul class="watch-src"><li>${ic('check')} Trial registry status: ${esc(t.status)}</li><li>${ic('check')} Company filings: no notices</li><li>${ic('check')} Sponsor news: nothing new</li></ul>
      <button class="btn danger" data-act="pause">Demo: simulate trial paused</button></section>`;
    const tl = [['06:02', 'Registry status changed', `${t.short}: Active, not recruiting → Suspended. Reason given: sponsor funding review (illustrative).`], ['06:05', 'Company filing found', `${t.sponsor}: notice of intention to appoint administrators (illustrative).`], ['06:10', 'Care lead and charity alerted first', `${f.careLead} and ${I.CHARITIES[f.charity].name} received the Continuity Plan and the family's current summary.`], ['08:40', 'Care lead reviewed', `${f.careLead} approved the family message and booked a call.`], ['08:45', 'Family message', 'You are here.']];
    return `${pageHead('A message about ' + esc(t.short), '', `<a class="btn ghost sm" href="#trials">${ic('back')} Trials</a>`)}
      <section class="card calm">
        <p class="calm-lead">${esc(f.carer)}, the company running ${esc(t.short)} has paused the study. We know this is hard news.</p>
        <p><b>Nothing changes in ${esc(f.child)}'s NHS care today.</b> ${esc(plan.contact.name)} already knows and will call you this week. Here is your plan B, agreed before ${esc(f.child)} joined.</p>
      </section>
      <div class="grid-2 planb">
        <section class="card"><h3>${ic('phone')} Who to call</h3><p><b>${esc(plan.contact.name)}</b>, ${esc(plan.contact.role)}</p><p class="tnum">${esc(plan.contact.phone)}</p></section>
        <section class="card"><h3>${ic('lock')} Where ${esc(f.child)}'s data is</h3><p>${esc(plan.data)}</p></section>
        <section class="card"><h3>${ic('arrow')} Next options</h3><ul>${plan.options.map((o) => `<li>${esc(o)}</li>`).join('')}</ul><p class="small muted">Talk these through with ${esc(plan.contact.name)}.</p></section>
        <section class="card"><h3>${ic('file')} Follow-up</h3><p>${esc(plan.followUp)}</p></section>
      </div>
      <section class="card mentor"><div class="mentor-head"><span class="mentor-av">${ic('heart')}</span><div><h2>${esc(f.mentor.who)} has been through this</h2></div></div><p>${esc(f.mentor.detail)}</p>
        ${fs.mentor === 'none' ? `<button class="btn primary" data-act="mentor">${ic('users')} I'd like to talk to them</button>` : fs.mentor === 'requested' ? `<div class="pending">${ic('eye')} Request sent. Double opt-in.</div><button class="btn sm ghost" data-act="mentoryes">Demo: simulate their yes</button>` : `<div class="ok-box">${ic('check')} You're connected.</div>`}</section>
      <p class="muted center small">${ic('passport')} ${esc(t.short)} stays in ${esc(f.child)}'s passport, as part of the story.</p>
      <details class="more"><summary>What happened behind the scenes</summary><ol class="tl">${tl.map(([time, a, b]) => `<li><span class="tl-t">${time}</span><div><b>${esc(a)}</b><p>${esc(b)}</p></div></li>`).join('')}</ol></details>
      <div class="row center"><button class="btn ghost sm" data-act="unpause">Undo simulation</button></div>`;
  }

  /* ---------- Demo sheet ---------- */
  function demoSheet() {
    sheet(`<h2>Demo</h2><p class="muted small">All families and data are fictional.</p>
      <h3>Family</h3>${Object.values(I.FAMILIES).map((x) => `<button class="fam-card ${x.id === S.fid ? 'on' : ''}" data-act="setfam" data-id="${x.id}"><span class="avatar">${esc(x.initials)}</span><div><b>${esc(x.child)}</b><span>${esc(x.blurb)}</span></div>${x.id === S.fid ? ic('check') : ''}</button>`).join('')}
      <h3>Scenes</h3><div class="col">
        <a class="btn ghost" href="#upload" data-act="close">1 · Add a letter</a>
        <a class="btn ghost" href="#map" data-act="close">2 · Personal map</a>
        <a class="btn ghost" href="#summary" data-act="close">3 · Specialist summary</a>
        <button class="btn ghost" data-act="pause">4 · Simulate trial paused</button>
      </div>
      <div class="row"><button class="btn danger sm" data-act="reset">Reset demo data</button><a class="btn ghost sm" href="../index.html">All styles</a></div>`);
  }

  /* ================= ACTIONS ================= */
  const A = {
    capmode: (el) => { LOG.mode = el.dataset.mode; rerender(); },
    capfind: () => { const t = document.getElementById('cap-text'); const v = t && t.value.trim(); if (!v) return toast('Write what you noticed first.'); LOG.text = v; LOG.date = document.getElementById('cap-date').value || I.TODAY; LOG.found = I.matchLog(v); LOG.step = 'suggest'; rerender(); },
    capedit: () => { LOG.step = 'write'; rerender(); },
    capadd: () => {
      const codes = [...document.querySelectorAll('.cap-found input:checked')].map((x) => x.dataset.code);
      FS().notes.push({ date: LOG.date, text: LOG.text, about: codes }); audit('Logged at home: ' + LOG.text.slice(0, 40)); save();
      const g = graph(); I.KG.focus = codes.length ? 'symptom:' + codes[0] : Object.keys(g.nodes).filter((k) => k.startsWith('note:')).pop();
      LOG = { mode: 'symptom', step: 'write', text: '', date: I.TODAY, found: [] }; rerender();
      toast(ic('check') + ` Added to ${esc(fam().child)}'s map. Not yet shared with the care coordinator.`);
    },
    notify: () => openNotify(),
    notifysend: () => {
      const ids = [...document.querySelectorAll('.notify-list input:checked')].map((x) => x.dataset.nid); const fs = FS(); fs.notified = fs.notified || {};
      ids.forEach((id) => { fs.notified[id] = I.TODAY; }); const urgent = document.getElementById('notify-urgent').checked;
      audit(`Care coordinator notified${urgent ? ' (urgent)' : ''}: ${ids.length} item(s)`); save(); closeSheet(); rerender();
      toast(ic('check') + ` ${esc(fam().careLead)} has been updated${ids.length ? ` about ${ids.length} item${ids.length > 1 ? 's' : ''}` : ''}.`);
    },
    expfmt: (el) => { EXP.fmt = el.dataset.f; document.querySelectorAll('.exp-fmt button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === EXP.fmt)); document.getElementById('exp-out').value = exportText(); },
    expopt: () => { setTimeout(() => { document.getElementById('exp-out').value = exportText(); }); },
    expcopy: () => { const t = document.getElementById('exp-out'); const done = () => toast(ic('check') + ' Copied. Paste it into your AI assistant as context.');
      if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(done, () => { t.select(); document.execCommand('copy'); done(); }); else { t.select(); document.execCommand('copy'); done(); } },
    ask: (el) => { const q = (el && el.dataset && el.dataset.q) || (document.getElementById('ask-q') || {}).value || ''; if (!q.trim()) return; const g = graph(); ASK.push({ q: q.trim(), a: I.answer(q.trim(), g, I.threeGraphs(g)) }); rerender(); const log = document.querySelector('.ask-log'); if (log) log.scrollTop = log.scrollHeight; const i = document.getElementById('ask-q'); if (i) i.focus(); },
    askshow: (el) => { I.KG.focus = el.dataset.id; go('#map'); },
    famreq: (el) => { const fs = FS(); fs.requests = fs.requests || {}; fs.requests[el.dataset.id] = 'requested'; audit('Chat request sent (double opt-in)'); save(); rerender(); toast('Request sent. They see a short anonymous profile and can say yes or no.'); },
    famyes: (el) => { const fs = FS(); fs.requests[el.dataset.id] = 'matched'; save(); rerender(); toast(ic('heart') + ' Both families said yes. Your chat is in Chats.'); },
    coordmsg: () => toast('Secure messaging with the care team is planned. For now, use Notify.'),
    openchat: (el) => { CHAT = el.dataset.id; route(); window.scrollTo(0, 0); },
    chatback: () => { CHAT = null; route(); window.scrollTo(0, 0); },
    chatreport: () => toast('Thanks. A moderator will review it. You can also block a member from their message.'),
    chatsend: (el) => {
      const t = document.getElementById('chat-text'); const v = t && t.value.trim(); if (!v) return toast('Write a message first.');
      const fs = FS(); fs.chats = fs.chats || {}; const id = el.dataset.id; const list = (fs.chats[id] = fs.chats[id] || []);
      const now = new Date(); const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      list.push({ me: true, t: I.TODAY + ' ' + hm, text: v }); save(); rerender();
      if (!list.some((m) => m.demo)) setTimeout(() => {
        const r = chatRooms().find((x) => x.id === id); if (!r) return;
        list.push({ demo: true, who: r.mentor ? r.title : 'Parent of a ' + (fam().age + 2) + '-year-old', t: I.TODAY + ' ' + hm, text: r.mentor ? 'Thank you for writing. That sounds like a lot to hold. Shall we talk on Thursday evening?' : 'Thanks for sharing. We had the same worry; happy to tell you what helped us.' });
        save(); if (location.hash === '#chats' && CHAT === id) rerender();
      }, 1600);
    },
    close: () => closeSheet(),
    nav: (el) => { closeSheet(); go(el.dataset.href); },
    demo: () => demoSheet(),
    setfam: (el) => { S.fid = el.dataset.id; S.recent = []; U = null; P = null; save(); closeSheet(); shell(); route(); },
    reset: () => sheet(`<h2>Reset the demo?</h2><p>All uploads, notes, sharing changes and simulations are cleared for every family.</p><div class="row"><button class="btn danger" data-act="resetyes">Reset</button><button class="btn ghost" data-act="close">Cancel</button></div>`),
    resetyes: () => { S = { fid: S.fid, fam: {}, recent: [] }; U = null; P = null; save(); closeSheet(); shell(); go('#home'); toast('Demo reset.'); },
    planned: (el) => {
      const w = el.dataset.what; const M = {
        nhs: ['Import from the NHS App', 'Planned for the pilot (integration level 1). With NHS login, families share their GP record and Patients Know Best data into Ithacare. Updates sync back to the Rare Disease Passport where available. Nothing is imported in this demo.'],
        lifearc: ['Send to LifeArc portal', 'Planned (integration level 2) through a research partnership. The Trial-Ready Pack would be accepted by the LifeArc rare disease trials portal for pre-screening.'],
        link: ['Secure link', 'Demo link copied: https://ithacare.example/s/' + Math.random().toString(36).slice(2, 8) + '. In the pilot, links expire and every view is logged.']
      }[w] || ['Planned', 'This integration is planned.'];
      if (w === 'link') { audit('Secure link created for the specialist summary'); save(); return toast(ic('link') + ' ' + M[1]); }
      sheet(`<h2>${M[0]} ${planned()}</h2><p>${M[1]}</p><p class="muted small">Ithacare plugs into what families and the NHS already use instead of replacing it.</p><button class="btn primary" data-act="close">OK</button>`);
    },
    node: (el) => nodeSheet(el.dataset.id),
    doc: (el) => {
      const g = graph(); const d = g.docById[el.dataset.id] || fam().newDocs.find((x) => x.id === el.dataset.id); if (!d) return;
      const facts = docFacts(d); const sum = I.summarise(d, facts, fam(), g);
      sheet(`<h2>${esc(d.title.replace(' (new)', ''))}</h2><p class="muted small">${fd(d.date)} · ${esc(d.author)} · ${esc(d.role)} · ${esc(d.org)}</p>
        <div class="tabs-lite"><h3>In plain words</h3></div><ul class="plain">${sum.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        <h3>Original letter</h3><div class="letter-text">${highlight(d.text, facts)}</div><p class="cite">Highlighted words were added to the map.</p>`);
    },
    questions: () => { const g = graph(); const latest = g.docs[g.docs.length - 1]; const s = I.summarise(latest, docFacts(latest), fam(), g); sheet(`<h2>Questions for next time</h2><p class="muted small">From ${esc(latest.title.replace(' (new)', ''))}</p><ol class="questions">${s.questions.concat(FS().asked.map((t) => 'Could ' + fam().child + ' be considered for the ' + t + ' study?')).concat(rqs()).map((q) => `<li>${esc(q)}</li>`).join('') || '<li>No open questions.</li>'}</ol><a class="btn ghost" href="#summary" data-act="close">Add to specialist summary</a>`); },
    chase: (el) => { FS().chased.push(el.dataset.id); audit('Asked care lead to chase: ' + el.dataset.id.split(':').pop()); save(); rerender(); toast(ic('check') + ' Sent to ' + esc(fam().careLead) + '. They will see it in their flags.'); },
    addnote: () => { const t = document.getElementById('note-text'); const v = t && t.value.trim(); if (!v) return toast('Write a note first.'); FS().notes.push({ date: I.TODAY, text: v }); audit('Family note added'); S.recent = ['note:' + (fam().notes.length + FS().notes.length - 1)]; save(); rerender(); toast(ic('check') + ' Saved to ' + esc(fam().child) + "'s map. Only you can see it."); },
    pickdoc: (el) => startExtract(fam().newDocs.find((x) => x.id === el.dataset.id)),
    pastedoc: () => {
      const text = document.getElementById('paste-text').value.trim(); if (text.length < 20) return toast('Paste a little more letter text first.');
      const author = document.getElementById('paste-author').value.trim() || 'Unknown clinician';
      startExtract({ id: 'C' + Date.now().toString(36), date: document.getElementById('paste-date').value || I.TODAY, title: 'Pasted letter', author, role: 'Clinician', org: 'Entered by family', text });
    },
    togglefact: (el) => { U.accept[el.dataset.key] = el.checked; rerender(); },
    commit: () => {
      const fs = FS(); const d = U.doc;
      if (fam().newDocs.some((x) => x.id === d.id)) fs.added.push(d.id); else fs.customDocs.push(d);
      fs.rejected[d.id] = U.facts.filter((x) => !U.accept[x.key]).map((x) => x.key);
      S.recent = U.facts.filter((x) => U.accept[x.key]).map((x) => x.key);
      audit('Letter added: ' + d.title.replace(' (new)', '') + ' (' + S.recent.length + ' facts)');
      U.step = 'done'; save(); rerender(); window.scrollTo(0, 0);
    },
    filtertype: (el) => { const t = el.dataset.type; hiddenTypes = hiddenTypes.includes(t) ? hiddenTypes.filter((x) => x !== t) : hiddenTypes.concat(t); rerender(); },
    scope: (el) => {
      const g = graph(); const n = g.nodes[el.dataset.id]; const s = el.dataset.scope; const cur = n.scopes.slice();
      FS().scopes[n.id] = cur.includes(s) ? cur.filter((x) => x !== s) : cur.concat(s);
      audit((cur.includes(s) ? 'Stopped sharing ' : 'Shared ') + n.label + ' for ' + I.SCOPES[s].toLowerCase()); save(); nodeSheet(n.id);
    },
    verify: (el) => { FS().verified.push(el.dataset.id); audit('Checked: ' + el.dataset.id.split(':').pop()); save(); nodeSheet(el.dataset.id); },
    delete: (el) => { const n = graph().nodes[el.dataset.id]; sheet(`<h2>Delete this fact?</h2><p><b>${esc(n.label)}</b> and all its links will be removed from the map, summaries and exports. This cannot be undone.</p><div class="row"><button class="btn danger" data-act="deleteyes" data-id="${esc(n.id)}">Delete</button><button class="btn ghost" data-act="close">Cancel</button></div>`); },
    deleteyes: (el) => { const n = graph().nodes[el.dataset.id]; FS().deleted.push(n.id); audit('Deleted fact: ' + n.label); save(); closeSheet(); rerender(); toast(ic('trash') + ' Deleted, with its links.'); },
    circle: (el) => { const m = circle().find((x) => x.id === el.dataset.m); const c = el.dataset.c; m.cats = m.cats.includes(c) ? m.cats.filter((x) => x !== c) : m.cats.concat(c); audit((m.cats.includes(c) ? 'Shared ' : 'Stopped sharing ') + I.TYPES[c].plural.toLowerCase() + ' with ' + m.name); save(); rerender(); },
    mentor: () => { FS().mentor = 'requested'; audit('Mentor request sent (double opt-in)'); save(); rerender(); },
    mentoryes: () => { FS().mentor = 'matched'; audit('Mentor match confirmed by both families'); save(); rerender(); toast(ic('heart') + ' Both families said yes.'); },
    cond: (el) => { const c = I.CONDITIONS.find((x) => x.code === el.dataset.code); sheet(`<h2>${esc(c.name)}</h2><p class="muted small">${esc(c.group)} · <code>${esc(c.code)}</code></p><p>${esc(c.overview)}</p><h3>The usual path</h3><ol class="pathway">${c.pathway.map((p) => `<li>${esc(p)}</li>`).join('')}</ol><h3>Charities</h3><ul class="dir">${c.charities.map((k) => `<li><b>${esc(I.CHARITIES[k].name)}</b><span>${esc(I.CHARITIES[k].note)}</span></li>`).join('')}</ul><p class="cite">Source: ${esc(c.source)}</p>`); },
    print: () => { try { window.print(); } catch (e) { /* sandboxed */ } toast(ic('print') + ' If no print dialog opened, use your browser’s Print (Ctrl/Cmd+P) to save as PDF.'); },
    sendlead: () => { audit('Quarterly summary sent to ' + fam().careLead + ' (demo)'); save(); toast(ic('check') + ' Sent to ' + esc(fam().careLead) + ' (demo).'); },
    rsq: (el) => { const fs = FS(); fs.rq = fs.rq || []; if (!fs.rq.includes(el.dataset.id)) fs.rq.push(el.dataset.id); audit('Saved a research question'); save(); rerender(); toast(ic('check') + ' Saved to your questions for the care team.'); },
    rsend: (el) => { const fs = FS(); fs.rsent = fs.rsent || {}; fs.rsent[el.dataset.id] = I.TODAY; audit('Shared a research paper with the care coordinator'); save(); rerender(); toast(ic('check') + ' Sent to ' + fam().careLead + ' with a link to the paper.'); },
    asktrial: (el) => { FS().asked.push(el.dataset.id); audit('Added question about ' + el.dataset.id); save(); rerender(); toast(ic('check') + ' Added to the specialist summary.'); },
    pause: () => { closeSheet(); const g = graph(); if (!I.enrolled(g).length) return toast(esc(fam().child) + ' is not in a trial. Switch to Lily to see the handover.'); FS().paused = true; audit('Programme Watch: HALO-3A suspended (simulated)'); save(); go('#watch'); setTimeout(() => toast(ic('alert') + ' Programme Watch detected a change. Care lead alerted first.'), 300); },
    unpause: () => { FS().paused = false; audit('Simulation undone'); save(); rerender(); },
    packtrial: (el) => { P.trial = el.dataset.id; rerender(); },
    packsec: (el) => { const k = el.dataset.k; P.sections = el.checked ? P.sections.concat(k) : P.sections.filter((x) => x !== k); rerender(); },
    packagree: (el) => { P.agree = el.checked; rerender(); },
    packnext: () => { P.step++; if (P.step === 4) { const t = I.TRIALS.find((x) => x.id === P.trial); FS().packs.unshift({ trial: t.short, sections: P.sections.slice(), expiry: P.expiry, at: I.TODAY }); audit('Trial-Ready Pack shared with ' + t.short + ' study team (' + P.sections.join(', ') + ')'); save(); } rerender(); window.scrollTo(0, 0); },
    packback: () => { P.step--; rerender(); },
    packreset: () => { P = null; rerender(); },
    downloadpack: () => { const blob = new Blob([JSON.stringify(P.json, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = P.json.id + '.json'; try { a.click(); } catch (e) { /* sandboxed */ } },
    copypack: () => { const t = JSON.stringify(P.json, null, 2); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(ic('check') + ' Pack copied to clipboard.'), () => toast('Copy not allowed here. Select the text above instead.')); },
    revoke: () => { const p = FS().packs.shift(); audit('Consent withdrawn for pack shared with ' + p.trial); save(); rerender(); toast('Consent withdrawn. No further sharing.'); }
  };
  const CHANGE = {
    photo: (el) => { const file = el.files && el.files[0]; if (!file) return; const d = fam().newDocs.find((x) => !FS().added.includes(x.id)); if (!d) return toast('Sample letter already added. Reset the demo to replay.'); toast(ic('camera') + ' Photo attached. Using the sample letter text (OCR planned).'); startExtract(d); },
    packexp: (el) => { P.expiry = el.value; }
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act; if (!A[act]) return;
    if (el.tagName === 'A' && act === 'close') { closeSheet(); return; }
    if (el.type !== 'checkbox' && el.type !== 'radio') e.preventDefault();
    A[act](el, e);
  });
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); A[e.target.dataset.act](e.target); }
  });
  window.addEventListener('hashchange', () => { closeSheet(); if (!location.hash.startsWith('#upload') && U && U.step === 'done') U = null; route(); window.scrollTo(0, 0); });

  shell(); route();
})(window.ITHA);
