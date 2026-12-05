/* Voyage · knowledge graph explorer (vanilla port of the NoteGraph pattern).
   Three graphs: My story (personal), What's known (public), Families like us (community).
   Size is degree. Hover or select dims everything but the neighbourhood. Hubs keep their labels.
   Drag a node to pin it. My story can also be read as a timeline, and through anyone's eyes (consent). */
(function (I) {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const relText = (r) => r.toLowerCase().replace(/_/g, ' ');
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = {
    centre: '#973f2a', body: '#cf6a4f', tests: '#2f7d95', dx: '#8e4466', treat: '#6f7d4b', care: '#b0802c', trials: '#6a5fa6', life: '#c0708a', sources: '#8a817a',
    cond: '#8e4466', sym: '#cf6a4f', test: '#2f7d95', path: '#b0802c', svc: '#6f7d4b', res: '#6a5fa6',
    cohort: '#973f2a', pattern: '#cf6a4f', journey: '#b0802c', helped: '#6f7d4b', trialx: '#6a5fa6', mentor: '#2f7d95'
  };
  const GRAPHS = [
    ['personal', 'My story', (f) => `${f.child} at the centre, seven areas around. Every fact is dated, sourced and carries who may see it.`],
    ['public', "What's known", () => 'A reference library with no centre, the same for everyone. Every entry has a trusted source and a last-updated date.'],
    ['community', 'Families like us', () => 'Groups and patterns, never people. A group only appears with 10 or more families.']
  ];
  const ST = { which: 'personal', view: 'map', sel: null, all: false, lens: 'family', hiddenGroups: { sources: true }, cache: {} };
  let M = null; // current mount

  /* ---------- layout ---------- */
  function degreeOf(G) { const d = {}; G.nodes.forEach((n) => { d[n.id] = 0; }); G.links.forEach((l) => { d[l.source]++; d[l.target]++; }); return d; }
  const radius = (n, deg) => (n.centre ? 24 : Math.min(19, 4.5 + Math.sqrt(deg[n.id] || 0) * 2.7));

  function forceLayout(which, G, deg) {
    const groups = I.GRAPH_GROUPS[which].map((x) => x[0]);
    const P = {}; const rnd = mulberry(which.length * 977 + G.nodes.length);
    const anchor = {};
    if (which === 'personal') {
      const areas = groups.slice(0, 7);
      areas.forEach((k, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; anchor[k] = [Math.cos(a) * 300, Math.sin(a) * 235]; });
      anchor.sources = [0, 0];
    } else if (which === 'public') {
      Object.assign(anchor, { res: [-470, -200], cond: [0, -200], sym: [470, -170], svc: [-470, 210], path: [0, 230], test: [470, 230] });
    } else {
      anchor.pattern = [0, 0];
    }
    const cohorts = G.nodes.filter((n) => n.kind === 'Cohort');
    cohorts.forEach((c, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / cohorts.length; P[c.id] = { x: Math.cos(a) * 250, y: Math.sin(a) * 200, anchor: [Math.cos(a) * 250, Math.sin(a) * 200] }; });
    G.nodes.forEach((n) => {
      if (P[n.id]) return;
      let a = anchor[n.group] || [0, 0]; if (which === 'personal' && n.group !== 'sources' && !n.hub && !n.centre) a = [a[0] * 1.55, a[1] * 1.55];
      if (which === 'community' && n.group !== 'pattern') { const c = n.id.split(':').slice(0, 2).join(':'); if (P[c]) a = [P[c].anchor[0] * 1.55, P[c].anchor[1] * 1.55]; }
      if (n.source === true) { const facts = G.links.filter((l) => l.target === n.id).map((l) => G.byId[l.source]).filter(Boolean); if (facts.length) { const ax = facts.map((f) => anchor[f.group] || [0, 0]); const mx = ax.reduce((s, p) => s + p[0], 0) / ax.length; const my = ax.reduce((s, p) => s + p[1], 0) / ax.length; const L = Math.hypot(mx, my) || 1; a = [mx / L * 470, my / L * 400]; } }
      P[n.id] = { x: a[0] + (rnd() - 0.5) * 80, y: a[1] + (rnd() - 0.5) * 80, anchor: a };
    });
    if (which === 'personal') { P.p.x = 0; P.p.y = 0; P.p.fixed = true; groups.slice(0, 7).forEach((k) => { const h = P['area:' + k]; if (h) { h.x = anchor[k][0]; h.y = anchor[k][1]; } }); }
    const ids = G.nodes.map((n) => n.id); const R = {}; G.nodes.forEach((n) => { R[n.id] = radius(n, deg); });
    for (let it = 0; it < 420; it++) {
      const alpha = 1 - it / 420;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = P[ids[i]]; const b = P[ids[j]]; let dx = b.x - a.x; let dy = b.y - a.y; let d2 = dx * dx + dy * dy || 0.01; const d = Math.sqrt(d2);
        const min = R[ids[i]] + R[ids[j]] + 22;
        let f = 2400 / d2; if (d < min) f += (min - d) * 0.6;
        f *= alpha; dx /= d; dy /= d;
        if (!a.fixed) { a.x -= dx * f; a.y -= dy * f; } if (!b.fixed) { b.x += dx * f; b.y += dy * f; }
      }
      G.links.forEach((l) => {
        const a = P[l.source]; const b = P[l.target]; const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1;
        const hub = l.rel === 'HAS' || l.rel === 'INCLUDES'; const same = G.byId[l.source].group === G.byId[l.target].group;
        const len = hub ? 80 : l.rel === 'FROM' ? 150 : same ? 70 : 170; const k = (hub ? 0.05 : same ? 0.035 : which === 'public' ? 0 : 0.006) * alpha;
        const f = (d - len) * k; const fx = dx / d * f; const fy = dy / d * f;
        if (!a.fixed) { a.x += fx; a.y += fy; } if (!b.fixed) { b.x -= fx; b.y -= fy; }
      });
      ids.forEach((id) => { const p = P[id]; if (p.fixed) return; const k = (which === 'community' ? 0.02 : which === 'public' ? 0.05 : 0.04) * alpha; p.x += (p.anchor[0] - p.x) * k; p.y += (p.anchor[1] - p.y) * k; });
      if (which === 'personal') groups.slice(0, 7).forEach((k) => { const h = P['area:' + k]; if (h) { h.x += (anchor[k][0] - h.x) * 0.2; h.y += (anchor[k][1] - h.y) * 0.2; } });
    }
    return P;
  }

  function timelineLayout(G, fam) {
    const lanes = I.GRAPH_GROUPS.personal.map((x) => x[0]);
    const dated = G.nodes.filter((n) => n.date); const ds = dated.map((n) => +new Date(n.date)); const t0 = Math.min(...ds); const t1 = Math.max(...ds, +new Date(I.TODAY));
    const W = 1100; const X = (d) => (+new Date(d) - t0) / (t1 - t0 || 1) * W; const LANE = 92; const P = {};
    P.p = { x: -330, y: (lanes.length - 1) * LANE / 2 };
    lanes.forEach((k, i) => {
      const y = i * LANE; if (G.byId['area:' + k]) P['area:' + k] = { x: -170, y };
      const inLane = G.nodes.filter((n) => n.group === k && !n.hub).map((n) => ({ n, x: n.date ? X(n.date) : W + 90 })).sort((a, b) => a.x - b.x);
      let last = -1e9; let flip = 0;
      inLane.forEach((o) => { let y2 = y; if (o.x - last < 34) { flip++; y2 = y + (flip % 2 ? -1 : 1) * Math.min(30, 13 * Math.ceil(flip / 2)); } else flip = 0; last = o.x; P[o.n.id] = { x: o.x, y: y2 }; });
    });
    const years = []; for (let y = new Date(t0).getFullYear() + 1; y <= new Date(t1).getFullYear(); y++) years.push({ x: X(y + '-01-01'), label: String(y) });
    return { P, axis: { years, today: X(I.TODAY), W, H: (lanes.length - 1) * LANE, lanes, LANE, undatedX: W + 90 } };
  }

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- mount ---------- */
  I.KG = {
    mount(root, opts) {
      const g = opts.g; const fam = g.fam; const GS = I.threeGraphs(g);
      if (ST.fam !== fam.id) { ST.fam = fam.id; ST.sel = null; ST.lens = 'family'; ST.cache = {}; }
      M = { root, opts, g, fam, GS, view: { x: 0, y: 0, k: 1, w: 600, h: 500, touched: false } };
      root.innerHTML = `
        <div class="kg">
          <div class="kg-graphs" role="tablist" aria-label="Which graph">${GRAPHS.map(([k, label]) => `<button role="tab" data-graph="${k}" aria-selected="${ST.which === k}"><span class="kg-gt">${label}</span><span class="kg-gc">${GS[k].nodes.length} nodes · ${GS[k].links.length} links</span></button>`).join('')}</div>
          <p class="kg-about"></p>
          <div class="kg-bar">
            <label class="kg-find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" placeholder="Find in this graph" aria-label="Find in this graph" autocomplete="off"><div class="kg-results" role="listbox"></div></label>
            <div class="kg-seg kg-views" aria-label="View"></div>
            <label class="kg-check"><input type="checkbox" class="kg-all"> All labels</label>
            <label class="kg-lens">Seen by <select class="kg-lens-sel"></select></label>
            <button class="kg-export" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 19h14"/></svg>Export for AI</button>
          </div>
          <div class="kg-body">
            <div class="kg-stagewrap">
              <div class="kg-stage" aria-label="Graph. Drag to pan, scroll or pinch to zoom, drag a node to pin it.">
                <svg class="kg-svg" role="img"><g class="cam"><g class="kg-axis"></g><g class="kg-links"></g><g class="kg-nodes"></g></g></svg>
                <ul class="kg-legend"></ul>
                <div class="kg-zoom"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="fit" aria-label="Fit to screen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
              </div>
              <div class="kg-list" hidden></div>
              <div class="kg-tl" hidden></div>
            </div>
            <aside class="kg-panel" aria-live="polite"></aside>
          </div>
        </div>`;
      wire();
      if (I.KG.focus && GS.personal.byId[I.KG.focus]) { ST.which = 'personal'; ST.sel = I.KG.focus; }
      I.KG.focus = null;
      render(true);
    }
  };

  function G() { return M.GS[ST.which]; }

  function wire() {
    const root = M.root; const svg = root.querySelector('.kg-svg'); const stage = root.querySelector('.kg-stage');
    root.querySelectorAll('[data-graph]').forEach((b) => b.addEventListener('click', () => { if (ST.which === b.dataset.graph) return; ST.which = b.dataset.graph; ST.sel = null; if (ST.which !== 'personal') ST.view = ST.view === 'timeline' ? 'map' : ST.view; M.view.touched = false; render(true); }));
    root.querySelector('.kg-all').addEventListener('change', (e) => { ST.all = e.target.checked; svg.classList.toggle('all', ST.all); });
    root.querySelector('.kg-lens-sel').addEventListener('change', (e) => { ST.lens = e.target.value; applyLens(); renderPanel(); });
    root.querySelector('.kg-views').addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (!b) return; ST.view = b.dataset.view; M.view.touched = false; render(true); });
    // search
    const q = root.querySelector('.kg-find input'); const res = root.querySelector('.kg-results');
    const matches = () => { const v = q.value.trim().toLowerCase(); return v ? G().nodes.filter((n) => !ST.hiddenGroups[n.group] && (n.label.toLowerCase().includes(v) || (n.code || '').toLowerCase().includes(v) || (n.kind || '').toLowerCase().includes(v))).slice(0, 8) : []; };
    q.addEventListener('input', () => { const m = matches(); res.innerHTML = m.length ? m.map((n) => `<button role="option" data-id="${esc(n.id)}"><i style="background:${COLORS[n.group]}"></i><span>${esc(n.label)}</span><small>${esc(n.kind)}</small></button>`).join('') : q.value.trim() ? '<p>Nothing matches.</p>' : ''; res.classList.toggle('open', !!q.value.trim()); });
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const m = matches(); if (m[0]) { select(m[0].id, true); res.classList.remove('open'); } } if (e.key === 'Escape') { q.value = ''; res.classList.remove('open'); } });
    res.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { select(b.dataset.id, true); res.classList.remove('open'); q.value = ''; } });
    // legend toggles
    root.querySelector('.kg-legend').addEventListener('click', (e) => { const b = e.target.closest('[data-group]'); if (!b) return; const k = b.dataset.group; ST.hiddenGroups[k] = !ST.hiddenGroups[k]; if (ST.view === 'list') renderList(); else render(false); });
    // zoom buttons
    root.querySelector('.kg-zoom').addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === 'fit') { M.view.touched = false; fit(true); } else zoomAt(b.dataset.z === 'in' ? 1.3 : 1 / 1.3, M.view.w / 2, M.view.h / 2, true); });
    // panel actions
    root.querySelector('.kg-panel').addEventListener('click', panelClick);
    root.querySelector('.kg-list').addEventListener('click', panelClick);
    root.querySelector('.kg-tl').addEventListener('click', (e) => { const b = e.target.closest('[data-group]'); if (b) { ST.hiddenGroups[b.dataset.group] = !ST.hiddenGroups[b.dataset.group]; renderTimeline(); return; } panelClick(e); });
    root.querySelector('.kg-export').addEventListener('click', () => M.opts.exportAI && M.opts.exportAI());

    // pointer: pan, pinch, drag-to-pin, tap-to-select
    const pts = new Map(); let mode = null; let start = null; let moved = 0; let pinch0 = null;
    const local = (e) => { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.kg-zoom, .kg-legend')) return;
      stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); moved = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), k: M.view.k, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; mode = 'pinch'; return; }
      const nodeEl = e.target.closest('.kg-n');
      start = { p: local(e), vx: M.view.x, vy: M.view.y, id: nodeEl && nodeEl.dataset.id };
      mode = nodeEl ? 'node' : 'pan'; stage.classList.add(mode === 'pan' ? 'panning' : 'dragging');
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return; const p = local(e); pts.set(e.pointerId, p);
      if (mode === 'pinch' && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); zoomTo(pinch0.k * d / pinch0.d, pinch0.mx, pinch0.my); moved = 99; return; }
      if (!start) return; const dx = p.x - start.p.x; const dy = p.y - start.p.y; moved = Math.max(moved, Math.hypot(dx, dy));
      if (mode === 'pan') { M.view.x = start.vx + dx; M.view.y = start.vy + dy; M.view.touched = true; applyView(); }
      else if (mode === 'node' && moved > 4) { const pos = M.pos[start.id]; if (!pos) return; pos.x = (p.x - M.view.x) / M.view.k; pos.y = (p.y - M.view.y) / M.view.k; pos.pinned = true; place(); }
    });
    const end = (e) => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (mode === 'node' && moved <= 4 && start) select(start.id === ST.sel ? null : start.id);
      else if (mode === 'pan' && moved <= 4) select(null);
      if (pts.size === 0) { mode = null; start = null; stage.classList.remove('panning', 'dragging'); }
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', (e) => { e.preventDefault(); const p = local(e); zoomAt(Math.exp(-e.deltaY * 0.0016), p.x, p.y); }, { passive: false });
    // hover = neighbourhood focus
    svg.addEventListener('pointerover', (e) => { const n = e.target.closest('.kg-n'); if (n && e.pointerType === 'mouse') focus(n.dataset.id); });
    svg.addEventListener('pointerout', (e) => { const n = e.target.closest('.kg-n'); if (n && e.pointerType === 'mouse' && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.kg-n') === n)) focus(ST.sel); });
    svg.addEventListener('keydown', (e) => { const n = e.target.closest('.kg-n'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(n.dataset.id); } });
    svg.addEventListener('focusin', (e) => { const n = e.target.closest('.kg-n'); if (n) focus(n.dataset.id); });
    window.addEventListener('resize', onResize);
  }
  function onResize() { if (!M || !document.body.contains(M.root)) { window.removeEventListener('resize', onResize); return; } size(); if (!M.view.touched) fit(false); }

  /* ---------- render ---------- */
  function render(refit) {
    const root = M.root; const which = ST.which; const graph = G();
    root.querySelectorAll('[data-graph]').forEach((b) => b.setAttribute('aria-selected', b.dataset.graph === which));
    root.querySelector('.kg-about').textContent = GRAPHS.find((x) => x[0] === which)[2](M.fam);
    const views = which === 'personal' ? [['map', 'Map'], ['timeline', 'Timeline'], ['list', 'List']] : [['map', 'Map'], ['list', 'List']];
    root.querySelector('.kg-views').innerHTML = views.map(([k, l]) => `<button data-view="${k}" aria-pressed="${ST.view === k}">${l}</button>`).join('');
    const lensSel = root.querySelector('.kg-lens-sel'); root.querySelector('.kg-lens').hidden = which !== 'personal';
    lensSel.innerHTML = `<option value="family">Your family (everything)</option>` + M.fam.circle.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}, ${esc(m.role)}</option>`).join(''); lensSel.value = ST.lens;
    const listEl = root.querySelector('.kg-list'); const stage = root.querySelector('.kg-stage'); const tl = root.querySelector('.kg-tl');
    stage.hidden = ST.view !== 'map'; listEl.hidden = ST.view !== 'list'; tl.hidden = ST.view !== 'timeline';
    root.querySelector('.kg-export').hidden = which !== 'personal';
    renderLegend();
    if (ST.view === 'list') { renderList(); renderPanel(); return; }
    if (ST.view === 'timeline') { renderTimeline(); renderPanel(); return; }

    const deg = degreeOf(graph); M.deg = deg;
    const key = M.fam.id + ':' + which + ':' + ST.view;
    let axis = null;
    if (ST.view === 'timeline') { const t = timelineLayout(graph, M.fam); M.pos = t.P; axis = t.axis; }
    else { if (!ST.cache[key]) ST.cache[key] = forceLayout(which, graph, deg); M.pos = ST.cache[key]; }
    const vis = (n) => !ST.hiddenGroups[n.group] && M.pos[n.id];
    const svg = root.querySelector('.kg-svg'); svg.classList.toggle('all', ST.all); svg.dataset.view = ST.view;
    svg.setAttribute('aria-label', `${GRAPHS.find((x) => x[0] === which)[1]} graph`);
    const labelFrom = which === 'public' ? 9 : 5;
    root.querySelector('.kg-links').innerHTML = graph.links.map((l, i) => {
      const a = graph.byId[l.source]; const b = graph.byId[l.target]; if (!vis(a) || !vis(b)) return '';
      const hub = l.rel === 'HAS' || l.rel === 'INCLUDES';
      return `<g class="kg-l${hub ? ' hub' : ''}${l.rel === 'FROM' ? ' src' : ''}" data-i="${i}"><line/><text class="kg-el">${esc(relText(l.rel))}</text></g>`;
    }).join('');
    root.querySelector('.kg-nodes').innerHTML = graph.nodes.filter(vis).map((n) => {
      const r = radius(n, deg); const d = deg[n.id] || 0; const orphan = d === 0;
      const lbl = n.centre || n.hub || n.mine || d >= labelFrom || (which === 'public' && /^Condition/.test(n.kind));
      const c = COLORS[n.group] || '#8a817a';
      return `<g class="kg-n${lbl ? ' lbl' : ''}${n.hub ? ' hub' : ''}${n.centre ? ' centre' : ''}${n.mine ? ' mine' : ''}${orphan ? ' orphan' : ''}" data-id="${esc(n.id)}" tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(n.kind)}, ${d} links" style="--c:${c}">
        ${n.mine ? `<circle class="ring" r="${r + 4.5}"/>` : ''}<circle class="dot" r="${r}"/>
        <text class="kg-nl" y="${r + 5}">${esc(n.label.length > 42 ? n.label.slice(0, 40) + '…' : n.label)}</text><title>${esc(n.label)}, ${d} link${d === 1 ? '' : 's'}</title></g>`;
    }).join('');
    // timeline axis
    const ax = root.querySelector('.kg-axis');
    ax.innerHTML = axis ? axis.years.map((y) => `<line class="yr" x1="${y.x}" x2="${y.x}" y1="-60" y2="${axis.H + 50}"/><text class="yr-t" x="${y.x + 6}" y="-44">${y.label}</text>`).join('') +
      `<line class="today" x1="${axis.today}" x2="${axis.today}" y1="-60" y2="${axis.H + 50}"/><text class="today-t" x="${axis.today + 6}" y="${axis.H + 46}">Today</text>` +
      axis.lanes.filter((k) => !ST.hiddenGroups[k]).map((k, i) => `<line class="lane" x1="-60" x2="${axis.undatedX + 40}" y1="${axis.lanes.indexOf(k) * axis.LANE}" y2="${axis.lanes.indexOf(k) * axis.LANE}"/>`).join('') +
      `<text class="yr-t" x="${axis.undatedX - 20}" y="-44">Ongoing</text>`  : which === 'public' ? I.GRAPH_GROUPS.public.filter(([k]) => !ST.hiddenGroups[k]).map(([k, label]) => {
        const ns = graph.nodes.filter((n) => n.group === k && M.pos[n.id]); if (!ns.length) return '';
        const cx = ns.reduce((t, n) => t + M.pos[n.id].x, 0) / ns.length; const y = Math.min(...ns.map((n) => M.pos[n.id].y)) - 34;
        return `<text class="zone-t" x="${cx.toFixed(0)}" y="${y.toFixed(0)}" style="--c:${COLORS[k]}">${esc(label)}</text>`; }).join('') : '';
    size(); place();
    if (refit || !M.view.touched) fit(false);
    focus(ST.sel); applyLens(); renderPanel();
  }

  function place() {
    const graph = G(); const P = M.pos; const root = M.root;
    root.querySelectorAll('.kg-n').forEach((el) => { const p = P[el.dataset.id]; el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); });
    root.querySelectorAll('.kg-l').forEach((el) => {
      const l = graph.links[+el.dataset.i]; const a = P[l.source]; const b = P[l.target]; const ln = el.firstChild; const t = el.lastChild;
      ln.setAttribute('x1', a.x.toFixed(1)); ln.setAttribute('y1', a.y.toFixed(1)); ln.setAttribute('x2', b.x.toFixed(1)); ln.setAttribute('y2', b.y.toFixed(1));
      t.setAttribute('x', ((a.x + b.x) / 2).toFixed(1)); t.setAttribute('y', ((a.y + b.y) / 2).toFixed(1));
    });
  }

  /* ---------- camera ---------- */
  function size() { const svg = M.root.querySelector('.kg-svg'); const r = svg.getBoundingClientRect(); M.view.w = r.width || 600; M.view.h = r.height || 500; svg.setAttribute('viewBox', `0 0 ${M.view.w} ${M.view.h}`); }
  function applyView() { const v = M.view; const svg = M.root.querySelector('.kg-svg'); svg.querySelector('.cam').setAttribute('transform', `translate(${v.x.toFixed(1)} ${v.y.toFixed(1)}) scale(${v.k.toFixed(4)})`); svg.style.setProperty('--k', v.k.toFixed(4)); }
  function fit(animate) {
    const ids = [...M.root.querySelectorAll('.kg-n')].map((el) => el.dataset.id); if (!ids.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; ids.forEach((id) => { const p = M.pos[id]; x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    if (ST.view === 'timeline') { x0 -= 30; y0 -= 70; y1 += 60; x1 += 30; }
    const v = M.view; const pad = 50; const k = Math.min(1.5, (v.w - pad * 2) / (x1 - x0 || 1), (v.h - pad * 2 - 30) / (y1 - y0 || 1));
    tween({ k, x: v.w / 2 - k * (x0 + x1) / 2, y: (v.h - 30) / 2 - k * (y0 + y1) / 2 + 4 }, animate);
  }
  function tween(to, animate) {
    const v = M.view; if (!animate || reduced()) { Object.assign(v, to); applyView(); return; }
    const from = { k: v.k, x: v.x, y: v.y }; const t0 = performance.now();
    const stepf = (t) => { const e = 1 - Math.pow(1 - Math.min(1, (t - t0) / 420), 3); v.k = from.k + (to.k - from.k) * e; v.x = from.x + (to.x - from.x) * e; v.y = from.y + (to.y - from.y) * e; applyView(); if (e < 1) requestAnimationFrame(stepf); };
    requestAnimationFrame(stepf);
  }
  function zoomTo(k, sx, sy) { const v = M.view; k = Math.max(0.25, Math.min(3.5, k)); const r = k / v.k; v.x = sx - (sx - v.x) * r; v.y = sy - (sy - v.y) * r; v.k = k; v.touched = true; applyView(); }
  function zoomAt(f, sx, sy, animate) { const v = M.view; if (!animate) return zoomTo(v.k * f, sx, sy); const k = Math.max(0.25, Math.min(3.5, v.k * f)); const r = k / v.k; v.touched = true; tween({ k, x: sx - (sx - v.x) * r, y: sy - (sy - v.y) * r }, true); }

  /* ---------- focus, selection, consent lens ---------- */
  function neighbours(id) { const s = new Set([id]); G().links.forEach((l) => { if (l.source === id) s.add(l.target); if (l.target === id) s.add(l.source); }); return s; }
  function focus(id) {
    const svg = M.root.querySelector('.kg-svg'); svg.classList.toggle('focus', !!id);
    const nb = id ? neighbours(id) : null;
    svg.querySelectorAll('.kg-n').forEach((el) => { el.classList.toggle('lit', !!nb && nb.has(el.dataset.id)); el.classList.toggle('sel', el.dataset.id === ST.sel); });
    svg.querySelectorAll('.kg-l').forEach((el) => { const l = G().links[+el.dataset.i]; el.classList.toggle('lit', !!id && (l.source === id || l.target === id)); });
  }
  function select(id, center) {
    ST.sel = id && G().byId[id] ? id : null;
    if (ST.sel && ST.hiddenGroups[G().byId[ST.sel].group]) { ST.hiddenGroups[G().byId[ST.sel].group] = false; render(false); }
    focus(ST.sel); renderPanel(); if (ST.view === 'timeline') renderTimeline();
    if (ST.sel && center && ST.view !== 'list' && M.pos[ST.sel]) { const p = M.pos[ST.sel]; const k = Math.max(M.view.k, 0.9); tween({ k, x: M.view.w / 2 - k * p.x, y: M.view.h * 0.45 - k * p.y }, true); M.view.touched = true; }
    if (ST.sel && window.innerWidth < 980 && ST.view !== 'list') { const pn = M.root.querySelector('.kg-panel'); if (pn && center !== false) pn.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }
  }
  function canSee(n, member) {
    if (!member) return true;
    if (n.centre || n.hub || n.everyone) return true;
    if (n.member) return n.member === member.id || member.cats.length > 0;
    if (n.fact) return member.cats.includes(n.type);
    if (n.kind === 'Continuity Plan') return member.cats.includes('trial');
    if (n.kind === 'Appointment' || n.kind === 'Clinician' || n.kind === 'Hospital or service') return member.cats.includes('referral');
    if (n.source) return member.cats.length > 2;
    return true;
  }
  function lensMember() { return ST.which === 'personal' && ST.lens !== 'family' ? M.fam.circle.find((m) => m.id === ST.lens) : null; }
  function applyLens() {
    const m = lensMember(); const svg = M.root.querySelector('.kg-svg'); svg.classList.toggle('lens', !!m);
    svg.querySelectorAll('.kg-n').forEach((el) => el.classList.toggle('veiled', !!m && !canSee(G().byId[el.dataset.id], m)));
  }

  /* ---------- legend, panel, list ---------- */
  function renderLegend() {
    const counts = {}; G().nodes.forEach((n) => { counts[n.group] = (counts[n.group] || 0) + 1; });
    M.root.querySelector('.kg-legend').innerHTML = I.GRAPH_GROUPS[ST.which].filter(([k]) => counts[k]).map(([k, label]) =>
      `<li><button data-group="${k}" aria-pressed="${!ST.hiddenGroups[k]}" title="${ST.hiddenGroups[k] ? 'Show' : 'Hide'} ${esc(label)}"><i style="--c:${COLORS[k]}"></i>${esc(label)}</button></li>`).join('');
  }
  function crossLinks(n) {
    const out = []; const g = M.g; const code = n.code;
    if (ST.which === 'personal' && n.fact) {
      const pid = n.type === 'symptom' ? 'sym:' + code : n.type === 'diagnosis' ? 'cond:' + code : n.type === 'trial' ? 'trial:' + code : null;
      if (pid && M.GS.public.byId[pid]) out.push(['public', pid, "See what's known"]);
      if (pid && M.GS.community.byId[pid]) out.push(['community', pid, 'See families like us']);
    } else if (ST.which !== 'personal' && code) {
      const kind = n.id.split(':')[0]; const pid = (kind === 'sym' ? 'symptom:' : kind === 'cond' ? 'diagnosis:' : kind === 'trial' ? 'trial:' : '') + code;
      if (g.nodes[pid]) out.push(['personal', pid, `See in ${M.fam.child}'s story`]);
      const other = ST.which === 'public' ? 'community' : 'public'; if (M.GS[other].byId[n.id]) out.push([other, n.id, other === 'public' ? "See what's known" : 'See families like us']);
    }
    if (ST.which === 'community' && n.kind === 'Cohort' && n.mine) out.push(['chats', '', 'Chat with families like us']);
    if (n.kind === 'Mentor pool') out.push(['chats', '', 'Open Chats']);
    return out;
  }
  function renderPanel() {
    const pn = M.root.querySelector('.kg-panel'); const graph = G(); const n = ST.sel && graph.byId[ST.sel];
    const groups = I.GRAPH_GROUPS[ST.which]; const counts = {}; graph.nodes.forEach((x) => { counts[x.group] = (counts[x.group] || 0) + 1; });
    const m = lensMember();
    if (!n) {
      pn.innerHTML = `<h2>${esc(GRAPHS.find((x) => x[0] === ST.which)[1])}</h2>
        <p class="kg-sum">${graph.nodes.length} nodes and ${graph.links.length} links. Bigger circles have more connections. Hover or tap a node to light up its neighbours; drag one to pin it.</p>
        ${m ? `<p class="kg-lensnote">Seen by <b>${esc(m.name)}</b> (${esc(m.role)}): faded facts are hidden from them.</p>` : ''}
        <ul class="kg-groups">${groups.filter(([k]) => counts[k]).map(([k, label, sub]) => `<li><i style="--c:${COLORS[k]}"></i><div><b>${esc(label)}</b> <span>${counts[k]}</span><p>${esc(sub)}</p></div></li>`).join('')}</ul>
        ${ST.which === 'community' && graph.hidden && graph.hidden.length ? `<p class="kg-note">${graph.hidden.length} smaller group${graph.hidden.length > 1 ? 's' : ''} (fewer than ${I.K_MIN} families) ${graph.hidden.length > 1 ? 'are' : 'is'} not shown, to protect privacy.</p>` : ''}
        ${ST.which === 'community' ? `<p class="kg-note">${esc(I.COMMUNITY_LABEL)}.</p>` : ''}
        ${ST.which === 'personal' ? `<p class="kg-note">Sources are hidden to keep the map calm. Turn them on in the legend.</p>` : ''}`;
      return;
    }
    const conns = graph.links.filter((l) => l.source === n.id || l.target === n.id).map((l) => { const out = l.source === n.id; const o = graph.byId[out ? l.target : l.source]; return { rel: l.rel, out, o }; }).filter((c) => c.o);
    const props = [];
    if (n.date) props.push(['Date', I.fmtDate(n.date)]);
    if (n.status) props.push(['Status', n.status]);
    if (n.code && !/service|family|mapping/.test(n.code)) props.push(['Code', `<code>${esc(n.code)}</code>`]);
    if (n.fact) { const docs = n.src.map((d) => M.g.docById[d]).filter(Boolean); props.push(['Source', docs.length ? docs.map((d) => `<button class="kg-go" data-doc="${esc(d.id)}">${esc(d.title.replace(' (new)', ''))}</button>`).join(', ') : 'Family note']); props.push(['Seen by', (n.scopes || []).length ? n.scopes.map((k) => I.SCOPES[k]).join(', ') : 'Family only']); }
    if (n.source && n.doc) props.push(['From', esc(n.sub)]);
    if (n.source && !n.doc && n.updated) props.push(['Source', esc(n.source)], ['Updated', I.fmtDate(n.updated)]);
    if (!n.fact && n.source && typeof n.source === 'string' && !props.some((p) => p[0] === 'Source')) props.push(['Source', esc(n.source)]);
    if (n.updated && !n.fact && !props.some((p) => p[0] === 'Updated')) props.push(['Updated', I.fmtDate(n.updated)]);
    const words = I.graphWords(ST.which, n, graph, M.g);
    const cross = crossLinks(n);
    const hidden = m && !canSee(n, m);
    pn.innerHTML = `<div class="kg-ph"><i style="--c:${COLORS[n.group]}"></i><span>${esc(n.kind)} · ${esc((groups.find((x) => x[0] === n.group) || [, 'Centre'])[1])}</span><button class="kg-x" data-close aria-label="Clear selection">×</button></div>
      <h2>${esc(n.label)}</h2>
      ${words ? `<p class="kg-words">${esc(words)}</p>` : ''}
      ${n.verified === false ? `<p class="kg-note">${esc(I.COMMUNITY_LABEL)}.</p>` : ''}
      ${n.fact ? careTag(n) : ''}
      ${hidden ? `<p class="kg-lensnote"><b>${esc(m.name)}</b> cannot see this.</p>` : m ? `<p class="kg-lensnote"><b>${esc(m.name)}</b> can see this.</p>` : ''}
      ${props.length ? `<dl class="kg-props">${props.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      <div class="kg-actions">${n.fact && n.pending ? `<button class="btn sm notify" data-notify="${esc(n.id)}">Notify care coordinator</button>` : ''}${n.fact ? `<button class="btn sm ${n.pending ? 'ghost' : 'primary'}" data-open="${esc(n.id)}">Full details and sharing</button>` : ''}${n.doc ? `<button class="btn sm primary" data-doc="${esc(n.doc)}">Read the letter</button>` : ''}${cross.map(([gk, id, label]) => gk === 'chats' ? `<a class="btn sm ghost" href="#chats">${esc(label)}</a>` : `<button class="btn sm ghost" data-jump="${gk}" data-id="${esc(id)}">${esc(label)}</button>`).join('')}</div>
      <h3>Connections <span class="count">${conns.length}</span></h3>
      <ul class="kg-conns">${conns.map((c) => `<li><span class="kg-rel">${c.out ? '' : '← '}${esc(relText(c.rel))}${c.out ? ' →' : ''}</span><button class="kg-go" data-sel="${esc(c.o.id)}"><i style="--c:${COLORS[c.o.group]}"></i>${esc(c.o.label)}</button></li>`).join('')}</ul>`;
  }
  function panelClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return select(null);
    if (b.dataset.sel) return select(b.dataset.sel, true);
    if (b.dataset.doc) return M.opts.openDoc(b.dataset.doc);
    if (b.dataset.open) return M.opts.openNode(b.dataset.open);
    if (b.dataset.notify) return M.opts.notify && M.opts.notify([b.dataset.notify]);
    if (b.dataset.jump) { ST.which = b.dataset.jump; if (ST.which !== 'personal' && ST.view === 'timeline') ST.view = 'map'; M.view.touched = false; ST.sel = b.dataset.id; render(true); select(b.dataset.id, true); }
  }
  function careTag(n) {
    if (n.notified) return `<p class="tag-care ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Care coordinator updated · ${I.fmtDate(n.notified, { day: 'numeric', month: 'short' })}</p>`;
    if (n.pending) return `<p class="tag-care wait">Not yet shared with the care coordinator</p>`;
    return '';
  }
  function renderTimeline() {
    const graph = G(); const el = M.root.querySelector('.kg-tl'); const groups = I.GRAPH_GROUPS.personal.slice(0, 7);
    const items = graph.nodes.filter((n) => n.date && !n.hub && !n.centre && !n.source && !ST.hiddenGroups[n.group]);
    const ahead = items.filter((n) => n.date > I.TODAY).sort((a, b) => a.date.localeCompare(b.date));
    const past = items.filter((n) => n.date <= I.TODAY).sort((a, b) => b.date.localeCompare(a.date));
    const area = (k) => (groups.find((x) => x[0] === k) || [, ''])[1];
    const row = (n) => {
      const d = new Date(n.date + 'T12:00:00'); const src = n.fact ? (n.src.length ? n.src.map((id) => M.g.docById[id]).filter(Boolean).map((x) => x.title.replace(' (new)', ''))[0] : 'Logged at home') : n.sub || '';
      return `<li><button class="tl-item${ST.sel === n.id ? ' on' : ''}" data-sel="${esc(n.id)}" style="--c:${COLORS[n.group]}">
        <span class="tl-date"><b>${d.getDate()}</b>${d.toLocaleDateString('en-GB', { month: 'short' })}</span>
        <span class="tl-body"><span class="tl-kind"><i></i>${esc(area(n.group))} · ${esc(n.kind)}</span><span class="tl-title">${esc(n.label)}</span>
        ${src ? `<span class="tl-src">${esc(src)}${n.status ? ' · ' + esc(n.status) : ''}</span>` : ''}${n.fact ? careTag(n) : ''}</span></button></li>`;
    };
    const byMonth = {}; past.forEach((n) => { const k = n.date.slice(0, 7); (byMonth[k] = byMonth[k] || []).push(n); });
    let lastYear = '';
    const months = Object.keys(byMonth).sort().reverse().map((k) => {
      const y = k.slice(0, 4); const head = y !== lastYear ? `<h3 class="tl-year">${y}</h3>` : ''; lastYear = y;
      return `${head}<section class="tl-month"><h4>${new Date(k + '-15').toLocaleDateString('en-GB', { month: 'long' })}</h4><ol>${byMonth[k].map(row).join('')}</ol></section>`;
    }).join('');
    el.innerHTML = `<div class="tl-filters" aria-label="Show areas">${groups.map(([k, label]) => `<button data-group="${k}" aria-pressed="${!ST.hiddenGroups[k]}" style="--c:${COLORS[k]}"><i></i>${esc(label)}</button>`).join('')}</div>
      ${ahead.length ? `<section class="tl-ahead"><h3 class="tl-year">Coming up</h3><ol>${ahead.map(row).join('')}</ol></section>` : ''}
      <div class="tl-today"><span>Today, ${I.fmtDate(I.TODAY)}</span></div>
      ${months || '<p class="kg-sum">Nothing in these areas yet.</p>'}`;
  }
  function renderList() {
    const graph = G(); const el = M.root.querySelector('.kg-list');
    const rows = graph.links.filter((l) => !ST.hiddenGroups[graph.byId[l.source].group] && !ST.hiddenGroups[graph.byId[l.target].group]);
    el.innerHTML = `<p class="kg-sum">Every link as a sentence: subject, relation, object. ${rows.length} links.</p><div class="kg-ttable"><table><thead><tr><th>Subject</th><th>Relation</th><th>Object</th></tr></thead><tbody>${rows.map((l) => { const a = graph.byId[l.source]; const b = graph.byId[l.target]; return `<tr><td><button class="kg-go" data-sel="${esc(a.id)}"><i style="--c:${COLORS[a.group]}"></i>${esc(a.label)}</button></td><td><code>${esc(relText(l.rel))}</code></td><td><button class="kg-go" data-sel="${esc(b.id)}"><i style="--c:${COLORS[b.group]}"></i>${esc(b.label)}</button></td></tr>`; }).join('')}</tbody></table></div>`;
  }
})(window.ITHA);
