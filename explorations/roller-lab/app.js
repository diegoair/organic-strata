/* Roller Lab — the page: wires the roller, the design canvas, the template, the simulator, the guide. */
(function () {
  'use strict';
  const O = window.Organica, RL = O.rollerLab;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const KEY = 'organica.rollerlab.state';

  const S = {
    roller: Object.assign({}, RL.ROLLERS[0]),
    mine: [],
    preset: {},   // the level-1 preset chosen per source (Reset goes back to it)   // the rollers measured by hand (diameter / length changed): listed first, kept across sessions
    skin: null, undo: [],
    gen: 'stripes', params: {}, apply: 'replace',
    brush: { state: 2, size: 5 },
    tpl: { mode: 'wrap', depth: true, core: true, tab: true, copies: 2, guide: true },
    ink: '#111111', importImg: null,
    tab: 'roller',
  };
  S.skin = RL.makeSkin(S.roller);

  for (const k in RL.GENS) S.params[k] = Object.fromEntries(RL.GENS[k].params.map(p => [p.k, p.def]));

  // Restore the last session (local only).
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      Object.assign(S.roller, saved.roller); Object.assign(S.tpl, saved.tpl);
      S.mine = Array.isArray(saved.mine) ? saved.mine : [];
      S.preset = saved.preset && typeof saved.preset === 'object' ? saved.preset : {};
      // Before the list of your rollers there was one measured roller, id 'custom': it becomes the first of them.
      if (S.roller.id === 'custom') { S.roller.id = 'my-1'; S.roller.name = 'My roller'; }
      if (S.roller.id.startsWith('my-') && !S.mine.some(r => r.id === S.roller.id)) S.mine.unshift(Object.assign({}, S.roller));
      // Zigzag's Shape (zigzag · wave · square) is a Sharpness now: carry the old choice over
      const zz = (saved.params || {}).zigzag;
      if (zz && 'wave' in zz) { zz.sharp = RL.SHAPE_SHARP[zz.wave] != null ? RL.SHAPE_SHARP[zz.wave] : 50; delete zz.wave; }
      for (const k in saved.params || {}) if (S.params[k]) Object.assign(S.params[k], saved.params[k]);
      S.gen = RL.GENS[saved.gen] ? saved.gen : S.gen;
      // A source whose controls changed since the save (a renamed or new control) left a mask the
      // panel no longer describes: drop the old keys and regenerate the skin from the panel.
      const sp = (saved.params || {})[S.gen] || {}, keys = RL.GENS[S.gen].params.map(q => q.k);
      const stale = keys.some(k => !(k in sp)) || Object.keys(sp).some(k => !keys.includes(k));
      for (const g in S.params) { const ks = RL.GENS[g].params.map(q => q.k); for (const k in S.params[g]) if (!ks.includes(k)) delete S.params[g][k]; }
      if (stale) saved.fresh = true;
      S.skin = RL.makeSkin(S.roller);
      if (!saved.fresh && saved.mask && saved.W === S.skin.W && saved.H === S.skin.H) { S.skin.m.set(Uint8Array.from(atob(saved.mask), c => c.charCodeAt(0) === 2 ? 2 : 0));   // an old half-deep step (1) is now remove
        if (saved.cover) S.skin.f = Uint8Array.from(atob(saved.cover), c => c.charCodeAt(0)); }
      else saved.fresh = true;
      S.restored = !saved.fresh;
    }
  } catch (e) { /* a broken save starts fresh */ }
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      const b64 = m => { let bin = ''; for (let i = 0; i < m.length; i += 8192) bin += String.fromCharCode.apply(null, m.subarray(i, i + 8192)); return btoa(bin); };
      try { localStorage.setItem(KEY, JSON.stringify({ roller: S.roller, mine: S.mine, preset: S.preset, tpl: S.tpl, params: S.params, gen: S.gen, W: S.skin.W, H: S.skin.H, mask: b64(S.skin.m), cover: S.skin.f ? b64(S.skin.f) : null })); } catch (e) { /* full: skip */ }
    }, 400);
  }

  // ─── Tabs ─────────────────────────────────────────────────────────────────────────────────
  function showTab(t) {
    S.tab = t;
    $$('nav.rl-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === t)));
    $$('.rl-pane').forEach(p => p.classList.toggle('on', p.dataset.pane === t));
    if (t === 'design') drawDesign();
    if (t === 'template') renderTemplate();
    if (t === 'sim') { sim.fit(); renderStrokes(); if (!sim.S.strokes.length) sim.rollLine(sim.S.getStroke(), $('#roll-dir').value === 'across' ? 'across' : 'down'); }   // an empty wall shows one line at once
    if (t === 'guide') renderGuide();
  }
  $$('nav.rl-tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

  function curLine() {
    const r = S.roller, C = RL.circ(r);
    $('#cur').innerHTML = `<b>${esc(r.name)}</b> · D ${r.D} mm · repeat ${C.toFixed(1)} mm · length ${r.L} mm`;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ─── 1 Roller ─────────────────────────────────────────────────────────────────────────────
  // A roller drawn in isometric 3D (axis along the iso x axis, seen from above: the lit end face, the core,
  // the axle), every roller at the same scale so the cards compare at a glance; dimension lines mark the two
  // sizes that matter. Pastel colours as an industrial-design render (the page's --rl-roller-* colours): one
  // per kind, your own rollers in peach.
  const TINT = { foam: '--rl-roller-butter', rubber: '--rl-roller-lilac', eva: '--rl-roller-mint', mine: '--rl-roller-peach', sleeve: '--rl-roller-sky' };
  const C30 = Math.cos(Math.PI / 6);
  function roller3d(r) {
    const s = 0.8, R = r.D / 2 * s, L = r.L * s, Rc = Math.min(0.9 * R, (r.core || r.D * 0.43) / 2 * s);
    const P = (x, y, z) => [(x - y) * C30, (x + y) / 2 - z];                    // isometric projection, z up
    const ring = (x, rad, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return P(x, rad * Math.cos(a), rad * Math.sin(a)); });
    const d = pts => 'M' + pts.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join('L') + 'Z';
    const hull = pts => {                                                       // convex hull (monotone chain): the body's silhouette
      const q = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      for (const p of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (const p of q.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    const back = ring(0, R), face = ring(L, R), core = ring(L, Rc);
    const body = hull(back.concat(face));
    const k = r.id.startsWith('my-') ? 'mine' : r.id.startsWith('sleeve') ? 'sleeve' : r.kind;
    const T = `var(${TINT[k] || TINT.foam})`, mix = (b, p) => `color-mix(in srgb, ${T}, ${b} ${p}%)`;
    // light across the body: perpendicular to the axis on screen
    const nx = -0.5, ny = C30, proj = body.map(p => p[0] * nx + p[1] * ny), lo = Math.min(...proj), hi = Math.max(...proj);
    const g = 'rl-g-' + r.id.replace(/\W/g, '');
    const ax0 = P(L, 0, 0), ax1 = P(L + 14 * s + 6, 0, 0);
    const dimY = R + 7, dL = [P(0, dimY, -R), P(L, dimY, -R)], dD = [P(0, dimY, -R), P(0, dimY, R)];   // both on the left side, clear of the lit face
    const tick = (p, dx, dy) => `<line x1="${p[0] - dx}" y1="${p[1] - dy}" x2="${p[0] + dx}" y2="${p[1] + dy}"/>`;
    // the sizes written small beside their lines: the length along its line (30°), the diameter upright and
    // reading up from just under mid-height, so on a short roller it stays clear of the length
    const mL = P(r.L / 2 * s, dimY + 9, -R), mD = P(0, dimY + 8, -R * 0.15);
    const lab = (p, rot, t, at = 'middle') => `<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" transform="rotate(${rot} ${p[0].toFixed(1)} ${p[1].toFixed(1)})" text-anchor="${at}" dominant-baseline="middle">${t}</text>`;
    const labels = `<g class="rl-3d__dim">${lab(mL, 30, r.L + ' mm')}${lab(mD, -90, 'Ø ' + r.D + ' mm', 'start')}</g>`;
    const all = body.concat([ax1], dL, dD, [mL, mD]), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const W = 250, H = 180, cx = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = (Math.min(...ys) + Math.max(...ys)) / 2 - H / 2;   // one frame for every roller: same scale, cards aligned
    return `<svg class="rl-3d" viewBox="${(cx - W / 2).toFixed(1)} ${y0.toFixed(1)} ${W} ${H.toFixed(1)}" aria-hidden="true">
      <defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${nx * lo}" y1="${ny * lo}" x2="${nx * hi}" y2="${ny * hi}">
        <stop offset="0" style="stop-color:${mix('var(--paper)', 20)}"/><stop offset="0.3" style="stop-color:${mix('var(--paper)', 45)}"/>
        <stop offset="0.6" style="stop-color:${T}"/><stop offset="1" style="stop-color:${mix('var(--mid)', 30)}"/></linearGradient></defs>
      <g stroke="${mix('var(--ink)', 28)}" stroke-width="0.7" stroke-linejoin="round">
        <path d="${d(body)}" fill="url(#${g})"/>
        <path d="${d(face)}" fill="${mix('var(--paper)', 30)}"/>
        <path d="${d(core)}" fill="${mix('var(--mid)', 30)}"/>
      </g>
      <line x1="${ax0[0]}" y1="${ax0[1]}" x2="${ax1[0]}" y2="${ax1[1]}" stroke="var(--mid)" stroke-width="2.6" stroke-linecap="round"/>
      <g stroke="var(--mid)" stroke-width="0.6">
        <line x1="${dL[0][0]}" y1="${dL[0][1]}" x2="${dL[1][0]}" y2="${dL[1][1]}"/>${tick(dL[0], 0, 3)}${tick(dL[1], 0, 3)}
        <line x1="${dD[0][0]}" y1="${dD[0][1]}" x2="${dD[1][0]}" y2="${dD[1][1]}"/>${tick(dD[0], 2.6, 1.5)}${tick(dD[1], 2.6, 1.5)}
      </g>${labels}</svg>`;
  }
  function card(r) {
    const on = r.id === S.roller.id, mine = r.id.startsWith('my-');
    return `<div class="rl-card" data-id="${r.id}" aria-current="${on}">
        ${roller3d(r)}
        <h3>${esc(r.name)}</h3>
        <div class="rl-dims"><div><b>${r.D}</b><span>mm diameter</span></div><div><b>${r.L}</b><span>mm length</span></div></div>
        <div class="rl-card__acts">
          <button class="btn${on ? ' btn--primary' : ''}" data-use="${r.id}">${on ? 'In use' : 'Use this roller'}</button>
          ${mine && !on ? `<button class="btn" data-del="${r.id}">Delete</button>` : ''}
        </div>
      </div>`;
  }
  function renderCards() {
    const mine = S.mine.slice().sort((a, b) => (b.id === S.roller.id) - (a.id === S.roller.id));
    $('#cards').innerHTML = (mine.length ? `<h2 class="rl-cards-h">Your rollers</h2><div class="rl-cards">${mine.map(card).join('')}</div>` : '') +
      `<h2 class="rl-cards-h">Catalogue</h2><div class="rl-cards">${RL.ROLLERS.map(card).join('')}</div>`;
    const all = S.mine.concat(RL.ROLLERS);
    $$('[data-use]').forEach(b => b.addEventListener('click', () => setRoller(Object.assign({}, all.find(r => r.id === b.dataset.use)))));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => { S.mine = S.mine.filter(r => r.id !== b.dataset.del); renderCards(); save(); }));
  }
  function fillRollerForm() {
    const r = S.roller;
    $('#r-D').value = r.D; $('#r-L').value = r.L;
    const d = RL.depths(r, S.tpl.core !== false);
    $('#r-derived').innerHTML = `Repeat <b>${RL.circ(r).toFixed(2)} mm</b> · foam wall ${d.wall.toFixed(1)} mm · cut ${d.remove} mm deep${d.core ? ', to the core' : ''}` +
      (r.kind === 'eva' ? ` · flat sheet ${(Math.PI * (r.pipe + r.t)).toFixed(1)} mm long` : '');
  }
  function setRoller(r) {
    S.undo.push(RL.cloneSkin(S.skin));
    S.skin = RL.resample(S.skin, r);
    S.roller = r;
    liveBase = null;   // the live snapshot belongs to the old roller's size
    curLine(); renderCards(); fillRollerForm(); save();
  }
  // Two measurements only: diameter and length. The core is not asked: it follows the diameter in the
  // roller's own proportion (it only sets the suggested cut depth, never the print). A size of 0 or less
  // (an emptied field reads as 0) is refused and the form goes back to the roller in use.
  const custom = patch => {
    const r = Object.assign({}, S.roller, patch);
    if (!(r.D > 0 && r.L > 0)) { fillRollerForm(); $('#r-derived').insertAdjacentHTML('afterbegin', '<b>Not taken:</b> diameter and length above 0.<br>'); return; }
    if (patch.D) r.core = Math.round(S.roller.core / S.roller.D * r.D * 10) / 10;
    // A measured roller is one of yours: changing yours updates it, changing a catalogue one adds a new one of yours.
    if (!S.roller.id.startsWith('my-')) {
      let n = 1; while (S.mine.some(m => m.id === 'my-' + n)) n++;
      Object.assign(r, { id: 'my-' + n, name: n === 1 ? 'My roller' : 'My roller ' + n });
      S.mine.unshift(r);
    } else S.mine = S.mine.map(m => m.id === r.id ? r : m);
    setRoller(Object.assign({}, r));
  };
  $('#r-D').addEventListener('change', e => custom({ D: +e.target.value }));
  $('#r-L').addEventListener('change', e => custom({ L: +e.target.value }));

  // ─── 2 Design ─────────────────────────────────────────────────────────────────────────────
  const dc = $('#design-canvas'), dctx = dc.getContext('2d');
  let view = { k: 1, ghost: 0.33 };
  let small = new Set();

  function drawDesign() {
    const sk = S.skin, stage = dc.parentElement.getBoundingClientRect();
    const ghostMm = sk.C * view.ghost;
    const k = Math.max(1, Math.min((stage.width - 60) / sk.L, (stage.height - 80) / (sk.C + 2 * ghostMm), 8));
    view.k = k;
    const W = Math.round(sk.L * k), Hm = Math.round(sk.C * k), Hg = Math.round(ghostMm * k);
    // the backing store at the screen's pixel ratio (2 on a retina screen): drawn at 1×, every edge stair-steps
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    dc.width = Math.round(W * dpr); dc.height = Math.round((Hm + 2 * Hg) * dpr); dc.style.width = W + 'px'; dc.style.height = (Hm + 2 * Hg) + 'px';
    dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Skin → smooth vector outlines (the same ones the template prints), filled at screen size: the 0.5 mm cells
    // no longer show as pixels. Black = keep. Tiny bits (red) stay cell by cell.
    const sx = W / sk.W, sy = Hm / sk.H;
    const pathOf = test => {
      const p = new Path2D();
      for (const l of RL.outlines(sk, test, false)) { p.moveTo(l[0][0] * sx, l[0][1] * sy); for (let i = 1; i < l.length; i++) p.lineTo(l[i][0] * sx, l[i][1] * sy); p.closePath(); }
      return p;
    };
    const keep = pathOf(s => s === 2);
    let red = null;
    if (small.size) {
      const img = new ImageData(sk.W, sk.H);
      for (const i of small) img.data.set([214, 48, 39, 255], i * 4);
      red = document.createElement('canvas'); red.width = sk.W; red.height = sk.H; red.getContext('2d').putImageData(img, 0, 0);
    }
    dctx.imageSmoothingEnabled = false;
    dctx.fillStyle = '#fff'; dctx.fillRect(0, 0, W, Hm + 2 * Hg);
    for (const [y, a] of [[Hg - Hm, 0.3], [Hg, 1], [Hg + Hm, 0.3]]) {
      dctx.save(); dctx.beginPath(); dctx.rect(0, y, W, Hm); dctx.clip(); dctx.translate(0, y); dctx.globalAlpha = a;
      dctx.fillStyle = 'rgb(17,17,17)'; dctx.fill(keep, 'evenodd');
      if (red) dctx.drawImage(red, 0, 0, W, Hm);
      dctx.restore();
    }
    dctx.globalAlpha = 1;
    // Seam lines and 10 mm grid.
    dctx.strokeStyle = 'rgba(194,85,27,0.9)'; dctx.lineWidth = 1; dctx.setLineDash([5, 4]);
    for (const y of [Hg, Hg + Hm]) { dctx.beginPath(); dctx.moveTo(0, y + 0.5); dctx.lineTo(W, y + 0.5); dctx.stroke(); }
    dctx.setLineDash([]);
    dctx.fillStyle = 'rgba(194,85,27,0.95)'; dctx.font = '11px ' + getComputedStyle(document.body).fontFamily;
    dctx.fillText('seam · one turn = ' + sk.C.toFixed(1) + ' mm ↓ rolling direction', 6, Hg - 6);
    dctx.fillText('A', 4, Hg + 14); dctx.textAlign = 'right'; dctx.fillText('B', W - 4, Hg + 14); dctx.textAlign = 'left';
  }

  function refreshChecks() {
    const c = RL.checks(S.skin, 9);
    small = new Set(c.small);
    const warn = [];
    if (c.small.length) warn.push(`${Math.round(c.small.length / RL.RES / RL.RES)} mm² in bits under 9 mm² (red): they tear off`);
    if (c.keepPct < 12 && !c.rings) warn.push('Under 12 % keeps the roller up: it may skid or fold');
    if (c.seamPct > 35) warn.push('The seam breaks the pattern (normal for an imported picture)');
    const thin = RL.lineThinnest(S.gen, S.params[S.gen] || {}, S.roller);
    if (thin != null && thin < 3) warn.push(`Lines as thin as ${thin.toFixed(1)} mm square to themselves (the slopes of the wave): foam under 3 mm tears off. Widen them, lower the Amplitude, lengthen the Period, or set Edges to round`);
    if (c.gaps.tightPct > 20) warn.push(`Gaps narrower than 1.5 × the bands beside them (tightest ${c.gaps.worst.toFixed(1)} ×): pressed, the foam spreads into them and the lines merge. 2–3 × prints clean`);
    $('#checks').innerHTML = `<span>Keep</span><b>${c.keepPct.toFixed(0)} %</b><span>Printing islands</span><b>${c.islands}</b>` +
      (thin != null ? `<span>Thinnest line</span><b>${thin.toFixed(1)} mm</b>` : '') +
      (c.rings ? `<span>Straight rings</span><b>${c.rings.length}</b><span class="rl-hint" style="grid-column:1/3">Cut them by spinning the roller against a still blade: no wrap needed.</span>` : '') +
      warn.map(w => `<span class="rl-warn" style="grid-column:1/3">${esc(w)}</span>`).join('');
  }
  function changedSkin(push) { if (push !== false) save(); refreshChecks(); if (S.tab === 'design') drawDesign(); }

  // Generator panel.
  $('#gen').innerHTML = Object.entries(RL.GENS).map(([k, g]) => `<option value="${k}">${esc(g.label)}</option>`).join('');
  function renderGenParams() {
    const G = RL.GENS[S.gen], p = S.params[S.gen];
    $('#gen').value = S.gen;
    $('#gen-hint').textContent = G.hint;
    $('#gen-file-row').hidden = S.gen !== 'image';
    // Level 1: the source's presets and a Reset that goes back to the one chosen
    const cur = S.preset[S.gen] || 'Default', reset = O.icons ? O.icons.get('reset') : '↺';
    const head = `<div class="rl-row rl-preset"><label for="gen-preset">Preset</label><select id="gen-preset">${RL.presetsOf(S.gen).map(x => `<option${x.name === cur ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` +
      `<button class="btn btn--icon" id="gen-reset" aria-label="Reset to ${esc(cur)}">${reset}</button></div>`;
    $('#gen-params').innerHTML = head + G.params.map(q => {
      const id = 'gp-' + q.k;
      // Level 2: a heading carries its section's presets and a Reset for that section only
      if (q.type === 'head') {
        const list = RL.sectionPresets(S.gen, q.k);
        return `<div class="rl-subh-row"><h3 class="rl-subh">${esc(q.label)}</h3>` +
          (list.length ? `<select data-sec="${q.k}" aria-label="${esc(q.label)} preset"><option value="">Preset</option>${list.map(x => `<option>${esc(x.name)}</option>`).join('')}</select>` : '<span></span>') +
          `<button class="btn btn--icon" data-sec-reset="${q.k}" aria-label="Reset ${esc(q.label)} to ${esc(cur)}">${reset}</button></div>`;
      }
      if (q.type === 'range') return `<div class="rl-row"><label for="${id}">${esc(q.label)}</label><input type="range" id="${id}" data-k="${q.k}" min="${q.min}" max="${q.max}" step="${q.step}" value="${p[q.k]}"><output>${p[q.k]}</output></div>`;
      if (q.type === 'select') return `<div class="rl-row"><label for="${id}">${esc(q.label)}</label><select id="${id}" data-k="${q.k}">${q.options.map(o => `<option${o === p[q.k] ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
      if (q.type === 'check') return `<div class="rl-row"><label for="${id}">${esc(q.label)}</label><input type="checkbox" id="${id}" data-k="${q.k}"${p[q.k] ? ' checked' : ''}></div>`;
      return `<div class="rl-row"><label for="${id}">${esc(q.label)}</label><input type="text" id="${id}" data-k="${q.k}" value="${esc(p[q.k])}"></div>`;
    }).join('');
    // a preset or a reset shows at once (Live or not): it is a whole new look, not a nudge
    const show = () => { renderGenParams(); if ($('#gen-live').checked) liveApply(); else { liveBase = null; apply(false); } };
    $('#gen-preset').addEventListener('change', e => { S.preset[S.gen] = e.target.value; Object.assign(p, RL.presetValues(S.gen, e.target.value)); save(); show(); });
    $('#gen-reset').addEventListener('click', () => { Object.assign(p, RL.presetValues(S.gen, cur)); show(); });
    $$('#gen-params [data-sec]').forEach(el => el.addEventListener('change', () => {
      const pr = RL.sectionPresets(S.gen, el.dataset.sec).find(x => x.name === el.value); if (!pr) return;
      Object.assign(p, pr.v); show();
    }));
    $$('#gen-params [data-sec-reset]').forEach(el => el.addEventListener('click', () => {
      const base = RL.presetValues(S.gen, cur);
      for (const k of RL.sectionKeys(S.gen, el.dataset.secReset)) p[k] = base[k];
      show();
    }));
    $$('#gen-params [data-k]').forEach(el => el.addEventListener('input', () => {
      const q = G.params.find(x => x.k === el.dataset.k);
      p[q.k] = q.type === 'range' ? +el.value : q.type === 'check' ? el.checked : el.value;
      if (el.nextElementSibling && el.nextElementSibling.tagName === 'OUTPUT') el.nextElementSibling.textContent = el.value;
      if ($('#gen-live').checked) liveApply();
    }));
  }
  $('#gen').addEventListener('change', e => { S.gen = e.target.value; renderGenParams(); if ($('#gen-live').checked) liveApply(); });
  segment('#apply-mode', v => { S.apply = v; });

  // Live: the first live change of a run snapshots the skin, the next ones re-apply onto that snapshot.
  let liveBase = null, liveT = 0, applying = 0;
  function liveApply() { clearTimeout(liveT); liveT = setTimeout(() => apply(true), 60); }
  async function apply(live) {
    const token = ++applying;
    if (liveBase && (liveBase.W !== S.skin.W || liveBase.H !== S.skin.H)) liveBase = null;
    if (!live || !liveBase) { S.undo.push(RL.cloneSkin(S.skin)); if (S.undo.length > 40) S.undo.shift(); }
    if (live && !liveBase) liveBase = RL.cloneSkin(S.skin);
    const base = live ? liveBase : S.skin;
    let g;
    try { g = await RL.generate(base, S.gen, S.params[S.gen], { img: S.importImg }); } catch (e) { console.warn('[roller-lab] generator', e); return; }
    if (token !== applying) return;
    if (!g) { $('#gen-hint').textContent = S.gen === 'image' ? 'Choose a file below: the roller shows it as soon as it loads.' : 'This source could not load here.'; return; }
    const next = RL.cloneSkin(base);
    RL.combine(next, g, S.apply);
    S.skin.m.set(next.m); S.skin.f = next.f;
    if (!live) liveBase = null;
    changedSkin();
  }
  $('#gen-apply').addEventListener('click', () => { liveBase = null; apply(false); });
  $('#gen-dice').addEventListener('click', () => {
    const p = S.params[S.gen];
    if ('seed' in p) { p.seed = 1 + Math.floor(Math.random() * 998); renderGenParams(); liveApply(); }
  });
  // Any edit that is not a live generator run closes the live run.
  const commit = () => { liveBase = null; };
  $('#gen-file').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    const url = f.type === 'image/svg+xml' || /\.svg$/i.test(f.name)
      ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(await f.text()) : URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => { S.importImg = im; commit(); apply(false); };
    im.src = url;
  });

  // Brush.
  segment('#brush-state', v => { S.brush.state = +v; });
  $('#brush-size').addEventListener('input', e => { S.brush.size = +e.target.value; $('#brush-size-o').textContent = e.target.value; });
  let painting = false;
  function brushAt(e) {
    const r = dc.getBoundingClientRect(), sk = S.skin;
    const u = (e.clientX - r.left) / r.width * sk.L;
    const ghost = sk.C * view.ghost, v = RL.mod((e.clientY - r.top) / r.height * (sk.C + 2 * ghost) - ghost, sk.C);
    const rad = S.brush.size / 2, rx = Math.ceil(rad / sk.cu), ry = Math.ceil(rad / sk.cv);
    const cx = Math.floor(u / sk.cu), cy = Math.floor(v / sk.cv);
    for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
      if ((dx * sk.cu) ** 2 + (dy * sk.cv) ** 2 > rad * rad) continue;
      const x = cx + dx; if (x < 0 || x >= sk.W) continue;
      sk.m[RL.mod(cy + dy, sk.H) * sk.W + x] = S.brush.state;
    }
    drawDesign();
  }
  dc.addEventListener('pointerdown', e => { commit(); S.undo.push(RL.cloneSkin(S.skin)); painting = true; dc.setPointerCapture(e.pointerId); brushAt(e); });
  dc.addEventListener('pointermove', e => { if (painting) brushAt(e); });
  dc.addEventListener('pointerup', () => { if (painting) { painting = false; changedSkin(); } });

  const edit = fn => () => { commit(); S.undo.push(RL.cloneSkin(S.skin)); fn(); changedSkin(); };
  $('#grow').addEventListener('click', edit(() => RL.growShrink(S.skin, 1)));
  $('#shrink').addEventListener('click', edit(() => RL.growShrink(S.skin, -1)));
  $('#clean').addEventListener('click', edit(() => { for (const i of RL.checks(S.skin, 9).small) S.skin.m[i] = 0; }));
  $('#invert').addEventListener('click', edit(() => { const m = S.skin.m; for (let i = 0; i < m.length; i++) m[i] = m[i] === 2 ? 0 : 2; if (S.skin.f) S.skin.f = S.skin.f.map(v => 255 - v); }));
  $('#fill-keep').addEventListener('click', edit(() => { S.skin.m.fill(2); S.skin.f = null; }));
  $('#undo').addEventListener('click', () => {
    commit();
    const prev = S.undo.pop(); if (!prev) return;
    if (prev.W !== S.skin.W || prev.H !== S.skin.H) S.skin = RL.resample(prev, S.roller); else { S.skin.m.set(prev.m); S.skin.f = prev.f; }
    changedSkin();
  });

  // ─── 3 Template ───────────────────────────────────────────────────────────────────────────
  segment('#tpl-mode', v => { S.tpl.mode = v; save(); renderTemplate(); }, S.tpl.mode);
  $('#tpl-depth').checked = S.tpl.depth; $('#tpl-tab').checked = S.tpl.tab; $('#tpl-copies').value = S.tpl.copies; $('#tpl-copies-o').textContent = S.tpl.copies; $('#tpl-guide').checked = S.tpl.guide;
  $('#tpl-depth').addEventListener('change', e => { S.tpl.depth = e.target.checked; save(); renderTemplate(); });
  $('#tpl-core').checked = S.tpl.core !== false;
  $('#tpl-core').addEventListener('change', e => { S.tpl.core = e.target.checked; save(); fillRollerForm(); renderTemplate(); });
  $('#tpl-tab').addEventListener('change', e => { S.tpl.tab = e.target.checked; save(); renderTemplate(); });
  $('#tpl-guide').addEventListener('change', e => { S.tpl.guide = e.target.checked; save(); renderTemplate(); });
  $('#tpl-copies').addEventListener('input', e => { S.tpl.copies = +e.target.value; $('#tpl-copies-o').textContent = e.target.value; save(); renderTemplate(); });
  function sheets() {
    const res = RL.buildSheets(S.skin, S.roller, S.tpl);
    if (S.tpl.guide) res.pages.push(RL.guidePage(S.roller, S.tpl, S.roller.kind === 'eva' || S.tpl.mode === 'flat' ? null : RL.ringsOf(S.skin)));
    return res;
  }
  let tplT = 0;
  function renderTemplate() {
    clearTimeout(tplT);
    tplT = setTimeout(() => {
      const res = sheets();
      $('#sheets').innerHTML = res.pages.map((p, i) => `<figure class="rl-sheet" style="margin:0"><div class="org-stage">${RL.penToSVG(p)}</div><figcaption>Sheet ${i + 1} of ${res.pages.length}${S.tpl.guide && i === res.pages.length - 1 ? ' · guide' : ''}</figcaption></figure>`).join('');
      const eva = S.roller.kind === 'eva';
      $('#tpl-hint').textContent = S.tpl.mode === 'wrap'
        ? 'Print, cut out, wrap around the roller and tape it. Cut through the paper into the foam, or trace the lines first.'
        : S.tpl.mode === 'stencil' ? `Cut the grey shapes out of the paper flat on the table, wrap it, dab colour through: the design is on the foam. Paper strips beyond both ends${res.bridges ? ` and ${res.bridges} bridge${res.bridges > 1 ? 's' : ''}` : ''} keep it in one piece.`
        : eva ? 'Tape it on the EVA sheet, cut it flat on the table, then glue the sheet around the pipe. The template is shorter than the outside of the roller: the foam stretches when it bends.'
          : 'For a flat foam or rubber sheet glued around a roller afterwards.';
      $('#tpl-info').innerHTML = `${res.tiles} sheet${res.tiles > 1 ? 's' : ''} for the roller${res.tiles > 1 ? ', with 10 mm overlaps and crosshairs' : ''}${res.rot ? ', turned to fit' : ''}. A4, vector.`;
    }, 80);
  }
  $('#dl-strip').addEventListener('click', () => O.download(RL.pdf([RL.diameterStripPage()]), O.stamp('roller-diameter-strip', 'pdf')));
  $('#dl-pdf').addEventListener('click', () => O.download(RL.pdf(sheets().pages), O.stamp('roller-template', 'pdf')));
  $('#dl-svg').addEventListener('click', () => {
    const pages = sheets().pages;
    pages.forEach((p, i) => setTimeout(() => O.downloadText(RL.penToSVG(p), O.stamp('roller-template-' + (i + 1), 'svg'), 'image/svg+xml'), i * 250));
  });

  // ─── 4 Simulate ───────────────────────────────────────────────────────────────────────────
  const INKS = ['#111111', '#e0412b', '#2546c8', '#f2c230', '#2f8f5b', '#ef8fb3', '#f4f1ea'];
  $('#inks').innerHTML = INKS.map(c => `<button style="background:${c}" data-c="${c}" aria-label="Ink ${c}" aria-pressed="${c === S.ink}"></button>`).join('') + '<input type="color" id="ink-custom" value="#111111" aria-label="Other ink">';
  $$('#inks [data-c]').forEach(b => b.addEventListener('click', () => { S.ink = b.dataset.c; $$('#inks [data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  $('#ink-custom').addEventListener('input', e => { S.ink = e.target.value; $$('#inks [data-c]').forEach(x => x.setAttribute('aria-pressed', 'false')); });
  $$('#s-pressure, #s-slip, #s-turns, #s-wobble').forEach(el => { const o = el.nextElementSibling; const up = () => { o.textContent = el.value; }; el.addEventListener('input', up); up(); });

  const sim = RL.createSim($('#sim-canvas'), { onChange: () => { renderStrokes(); } });
  sim.S.getStroke = () => ({
    skin: RL.cloneSkin(S.skin), color: S.ink, rollerName: S.roller.name,
    pressure: +$('#s-pressure').value / 100, slip: +$('#s-slip').value / 100, turns: +$('#s-turns').value,
    wobble: +$('#s-wobble').value / 100, phase: 0,
  });
  $('#wall-size').addEventListener('change', e => { const [w, h] = e.target.value.split('x').map(Number); sim.setWall({ w, h }); });
  $('#wall-tex').addEventListener('change', e => sim.setWall({ tex: e.target.value }));
  $('#wall-color').addEventListener('change', e => sim.setWall({ color: e.target.value }));
  $('#roll-line').addEventListener('click', () => sim.rollLine(sim.S.getStroke(), $('#roll-dir').value === 'across' ? 'across' : 'down'));
  $('#fill-wall').addEventListener('click', () => sim.fillWall(sim.S.getStroke(), 4, $('#fill-aligned').checked));
  $('#s-undo').addEventListener('click', () => sim.undo());
  $('#s-clear').addEventListener('click', () => sim.clear());
  $('#dl-png').addEventListener('click', async () => O.download(await sim.png(), O.stamp('roller-wall', 'png')));
  $('#dl-plan').addEventListener('click', () => O.downloadText(sim.planSVG(), O.stamp('roller-plan', 'svg'), 'image/svg+xml'));
  function renderStrokes() {
    const st = sim.S.strokes;
    $('#strokes').innerHTML = st.map((s, i) => `<div class="rl-stroke"><i class="sw" style="background:${s.color}"></i>
      <span>${i + 1} · ${((s.length || 0) / 1000).toFixed(2)} m${s.slip ? ` · skid ${Math.round(s.slip * 100)}` : ''}</span>
      <button data-a="toggle" data-i="${i}" aria-label="${s.visible ? 'Hide' : 'Show'} stroke ${i + 1}">${O.icons.get(s.visible ? 'eye' : 'eye-off')}</button>
      <button data-a="up" data-i="${i}" aria-label="Move stroke ${i + 1} back">${O.icons.get('arrow-up')}</button>
      <button data-a="down" data-i="${i}" aria-label="Move stroke ${i + 1} forward">${O.icons.get('arrow-down')}</button>
      <button data-a="del" data-i="${i}" aria-label="Delete stroke ${i + 1}">${O.icons.get('trash')}</button></div>`).join('') || '<p class="rl-hint">No strokes yet.</p>';
    $$('#strokes button').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i, a = b.dataset.a;
      if (a === 'toggle') sim.toggle(i); else if (a === 'up') sim.move(i, -1); else if (a === 'down') sim.move(i, 1); else sim.remove(i);
    }));
    const len = st.reduce((a, s) => a + (s.visible ? s.length || 0 : 0), 0);
    const area = st.reduce((a, s) => { if (!s.visible) return a; let k = 0; for (const v of s.skin.m) if (v) k++; return a + (s.length || 0) * s.skin.L * k / s.skin.m.length; }, 0) / 1e6;
    const turns = st.reduce((a, s) => a + (s.visible ? (s.length || 0) / s.skin.C : 0), 0);
    $('#sim-stats').innerHTML = `<span>Rolled</span><b>${(len / 1000).toFixed(1)} m</b><span>Turns</span><b>${Math.round(turns)}</b><span>Painted area</span><b>${area.toFixed(2)} m²</b><span>Paint, roughly</span><b>${Math.max(10, Math.round(area * 130))} ml</b>`;
  }

  // ─── 5 Guide and shopping ─────────────────────────────────────────────────────────────────
  function renderGuide() {
    const r = S.roller;
    const steps = RL.guideSteps(r, S.tpl, r.kind === 'eva' || S.tpl.mode === 'flat' ? null : RL.ringsOf(S.skin));
    $('#guide').innerHTML = `
      <h2>From the screen to the wall</h2>
      <p class="rl-hint">${esc(r.name)} · repeat ${RL.circ(r).toFixed(1)} mm · length ${r.L} mm · foam wall ${RL.foamWall(r).toFixed(1)} mm</p>
      <ol>${steps.map(([h, b]) => `<li><b>${esc(h)}.</b> ${esc(b)}</li>`).join('')}</ol>
      <h3>Safety</h3><p>${esc(RL.SAFETY)}</p>
      <h3>Beyond the cut roller</h3>
      <ul>
        <li><b>The skid.</b> Lock the roller (a nail through the frame, or tape across) and drag it: one row of the skin smears into long stripes. Half-locked, it stutters: try Skid 30–60 with Wobble in the simulator.</li>
        <li><b>Two rollers, one repeat.</b> Cut two rollers of the same diameter from complementary templates (Invert): a two-colour print in register, second pass on top.</li>
        <li><b>Two diameters, one wall.</b> A Ø 35 and a Ø 38 roller drift against each other by 9 mm a turn: overlapping passes make slow moiré waves. Fill the wall, then fill it again with the other roller.</li>
        <li><b>Diagonal and curved passes.</b> The same roller turned 45° or rolled along a curve becomes another pattern; drag freely in the simulator.</li>
        <li><b>No cutting at all.</b> Rubber bands, string or tape wound around a plain roller: quick stripes and spirals to test a rhythm before cutting foam.</li>
        <li><b>Stencil plus roller.</b> Roll a pattern through a cut stencil (an FVS or Halide export cut in card): the pattern fills a shape.</li>
      </ul>
      <h3>What to buy</h3>
      <p><b>To start:</b> a 10-pack of 11 cm superfine mini foam rollers and one frame, a snap-off cutter, a marker, tape. Then make your own EVA rollers for any repeat.</p>
      <table><tr><th>Roller</th><th>Repeat</th><th>Search for</th></tr>
        ${RL.ROLLERS.map(x => `<tr><td>${esc(x.name)}</td><td>${RL.circ(x).toFixed(0)} mm</td><td><i>${esc(x.it)}</i></td></tr>`).join('')}</table>
      <h3>Where</h3>
      <table><tr><th>Kind</th><th>Shops</th><th>For</th></tr>
        ${RL.SHOPS.map(s => `<tr><td>${esc(s.kind)}</td><td>${esc(s.names)}</td><td>${esc(s.buy)}</td></tr>`).join('')}</table>
      <p class="rl-hint">Brands size their rollers differently: always measure before you print.</p>
      <h3>Tools</h3><ul>${RL.KIT.map(k => `<li>${esc(k)}</li>`).join('')}</ul>`;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────────────────
  function segment(sel, onPick, initial) {
    const btns = $$(sel + ' button');
    if (initial != null) btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(initial))));
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); onPick(b.dataset.v); }));
  }

  // ─── Boot ─────────────────────────────────────────────────────────────────────────────────
  O.icons && O.icons.mount();
  curLine(); renderCards(); fillRollerForm(); renderGenParams();
  if (!S.restored) { liveBase = null; S.undo = []; apply(false).then(() => { S.undo = []; }); } else refreshChecks();
  window.addEventListener('resize', () => { if (S.tab === 'design') drawDesign(); });
  window.rollerLab = { S, sim };   // for the console
})();
