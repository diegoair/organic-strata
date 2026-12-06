#!/usr/bin/env node
// FVS Symbol › off the grid (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §3): a cell's content detached from the grid is a free
// layer at the tail of the cells (`free: { x, y, w, h }` in fractions of the sheet), drawn where it was — the same place,
// size and turn — on top; its cell is left empty. A grid change, Arrange, Suggest and the Zones leave it as it is; Clear
// takes it away; Back to the grid puts it in its own cell (or the nearest empty one); Delete removes it; Fit / Clip skip it.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-free.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  const nm = F.saveElementVariant(0, false, false, '0°', 'Free test ' + Date.now().toString(36));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 3); set('symgen-rows', 2); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  let C = F.state.symbolCells;
  ['#ff0000', '#0000ff', '#00ff00', '#000000'].forEach((col, i) => { F.patchCell(C[i], F.railPatch('element', nm)); C[i].color = col; });
  C[1].rotation = 30; C[1].scale = 0.7; C[1].flipH = true;
  F.state.symbolClipEnabled = false; F.state.symbolOverlap.amount = 0;
  F.renderSymbol(); await w(200);
  const n = F.state.symbolCells.length;
  const itemOf = i => F.buildSymbolItems().find(it => it.index === i);
  const before = itemOf(1);
  // Detach cell 1
  const made = F.detachCells([1]); C = F.state.symbolCells; F.renderSymbol(); await w(100);
  const after = itemOf(made[0]);
  check('Detach: one free layer at the tail, its cell empty', made.length === 1 && made[0] === n && C.length === n + 1 && C[1].source === 'empty' && !!C[n].free, JSON.stringify(made) + ' / ' + C.length);
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  check('…drawn where it was: place, size, turn, flip', after && near(after.cx, before.cx) && near(after.cy, before.cy) && near(after.scaleX, before.scaleX) && near(after.scaleY, before.scaleY) && after.rotation === before.rotation, JSON.stringify([before.cx, before.cy, before.scaleX, before.rotation]) + ' → ' + JSON.stringify(after && [after.cx, after.cy, after.scaleX, after.rotation]));
  check('…on top (drawn last)', F.buildSymbolItems().slice(-1)[0].index === n, F.buildSymbolItems().map(it => it.index).join(','));
  const svg = F.buildSymbolSVG();
  check('…in the SVG, with a click area of its own', new RegExp('data-cell-index="' + n + '"><rect [^>]*transform="translate').test(svg), 'no hit rect');
  // selection outline + marquee bounds
  F.state.symbolSelection = new Set([n, 0]); F.renderSymbolCanvasOnly();
  check('selected with a grid cell: its own box outlined', /sym-free-box/.test(F.buildSelectionOutlineSVG()), 'no box');
  F.state.symbolSelection = new Set([n]); F.renderSymbolCanvasOnly();
  check('…alone: the handle draws it, no outline', !/sym-free-box/.test(F.buildSelectionOutlineSVG()), 'outline');
  check('the marquee reaches it (symbolCellBounds)', F.symbolCellBounds().some(b => b.index === n && b.free), 'not in bounds');
  // Fit / Clip skip it
  check('Fit and Clip to cell skip a free layer', F.fitTargetIndices().length === 0 && !F.cellClips(C[n]), F.fitTargetIndices().join(','));
  // a grid change keeps it as it is, once
  const keep = JSON.stringify(C[n]);
  set('symgen-cols', 4); await w(600);
  C = F.state.symbolCells;
  const tails = C.filter(c => c && c.free);
  check('a grid change: the free layer stays, once, as it was', tails.length === 1 && JSON.stringify(tails[0]) === keep && C.indexOf(tails[0]) === C.length - 1, tails.length + ' / ' + C.length);
  // Zones / the Figure's rules leave it
  const z = F.applyZones(C, F.getSymbolGrid(), [{ when: {}, do: { empty: true } }]);
  check('a rule over every cell leaves the free layer', z.cells.filter(c => c.free).length === 1 && z.cells.filter(c => c.free)[0].source !== 'empty', JSON.stringify(z.cells.slice(-1)));
  // Arrange keeps it
  F.state.symbolSelection.clear();
  F.generateSymbolCells(); await w(150);
  check('Arrange: the free layer stays', F.state.symbolCells.filter(c => c.free).length === 1 && F.state.symbolCells.slice(-1)[0].free, F.state.symbolCells.length);
  // Back to the grid: its own cell if empty, else the nearest empty one
  C = F.state.symbolCells; const fi = C.length - 1, own = C[fi].free.from;
  C.forEach((c, i) => { if (i < fi) C[i] = F.emptySymbolCell(); });
  const r = F.attachFree([fi]); C = F.state.symbolCells;
  check('Back to the grid: into its own cell, the tail gone', r.placed[0] === own && !C.some(c => c.free) && C[own].source !== 'empty' && C[own].free == null && C[own].z == null, JSON.stringify(r));
  const d2 = F.detachCells([own]); C = F.state.symbolCells;
  F.patchCell(C[own], F.railPatch('element', nm));
  const r2 = F.attachFree(d2);
  check('…its cell taken: the nearest empty cell', r2.placed.length === 1 && r2.placed[0] !== own && F.state.symbolCells[r2.placed[0]].source !== 'empty', JSON.stringify(r2));
  // no empty cell: it stays off the grid
  F.state.symbolCells.forEach((c, i) => { if (c.source === 'empty') F.patchCell(c, F.railPatch('element', nm)); });
  const d3 = F.detachCells([0]); F.patchCell(F.state.symbolCells[0], F.railPatch('element', nm));
  const r3 = F.attachFree(d3);
  check('…no empty cell: it stays, counted', r3.placed.length === 0 && r3.left === 1 && F.state.symbolCells.slice(-1)[0].free, JSON.stringify(r3));
  // Delete: an emptied free layer goes
  const fl = F.state.symbolCells.length - 1;
  F.state.symbolSelection = new Set([fl]);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true })); await w(100);
  check('Delete removes a free layer', !F.state.symbolCells.some(c => c.free) && F.state.symbolSelection.size === 0, F.state.symbolCells.length);
  // saved and read back (the working Symbol), Clear takes it away
  F.detachCells([2]); F.renderSymbol(); await w(700);
  const entry = F.buildSymbolLibraryEntry();
  check('the library entry carries it', entry.cells.filter(c => c.free).length === 1, entry.cells.length);
  await F.loadFigureTier(); const lvl = F.symbolLevelFromLiveState();
  check('…and the Figure\\'s Symbol level', lvl.cells.filter(c => c.free).length === 1, lvl.cells.length);
  q('btn-symbol-clear').click(); await w(60); if (F.state.symbolCells.some(c => c.free)) { q('btn-symbol-clear').click(); } await w(150);
  check('Clear: the free layers go, every grid cell empty', !F.state.symbolCells.some(c => c.free) && F.state.symbolCells.every(c => c.source === 'empty'), F.state.symbolCells.length);
  // the panel: Detach / Back to the grid, the place rows, the Fit / Clip reasons
  C = F.state.symbolCells;
  [0, 1].forEach(i => F.patchCell(C[i], F.railPatch('element', nm)));
  F.state.symbolSelection = new Set([0, 1]); F.state.selOpen = true; F.renderSymbolCanvasOnly(); F.renderCellPropertiesPanel(); F.renderSelectionPanel(); await w(80);
  check('two grid cells: Detach on, Back to the grid off, no place rows', !q('btn-sel-detach').disabled && q('btn-sel-attach').disabled && q('sel-free-place').hidden, [q('btn-sel-detach').disabled, q('btn-sel-attach').disabled, q('sel-free-place').hidden].join(','));
  q('btn-sel-detach').click(); await w(150);
  const sel = [...F.state.symbolSelection];
  check('Detach: the selection is the two free layers', sel.length === 2 && sel.every(i => F.state.symbolCells[i].free), JSON.stringify(sel));
  check('…their place rows show, Scale and Padding hide', !q('sel-free-place').hidden && q('row-cellprop-scale').hidden && q('cellprop-pad').hidden && !q('btn-sel-attach').disabled && q('btn-sel-detach').disabled, [q('sel-free-place').hidden, q('row-cellprop-scale').hidden, q('cellprop-pad').hidden].join(','));
  check('…Fit and Clip say there is no cell', /free layers \\(no cell to fit\\)/.test(q('btn-symbol-fit-all-cover').getAttribute('aria-label')) && /free layers \\(no cell to clip to\\)/.test(q('btn-view-clip') ? '' : q('btn-symbol-view-clip').getAttribute('aria-label')), q('btn-symbol-fit-all-cover').getAttribute('aria-label') + ' / ' + q('btn-symbol-view-clip').getAttribute('aria-label'));
  set('rg-cellprop-free-x', 20); set('rg-cellprop-free-rot', 45); await w(80);
  check('X and Rotation move and turn them', sel.every(i => Math.abs(F.state.symbolCells[i].free.x - 0.2) < 1e-9 && F.state.symbolCells[i].rotation === 45), JSON.stringify(sel.map(i => [F.state.symbolCells[i].free.x, F.state.symbolCells[i].rotation])));
  q('btn-sel-attach').click(); await w(150);
  check('Back to the grid: both in cells, nothing free, Scale back', !F.state.symbolCells.some(c => c.free) && [...F.state.symbolSelection].every(i => F.state.symbolCells[i].source !== 'empty') && !q('row-cellprop-scale').hidden && q('sel-free-place').hidden, F.state.symbolCells.length);
  // ── step 2: the handle ──
  const [h] = F.detachCells([0]); F.state.symbolSelection = new Set([h]); F.renderSymbolCanvasOnly(); F.renderCellPropertiesPanel(); await w(120);
  const L = () => F.state.symbolCells[h], box = () => document.querySelector('#sym-free-handle .fvs-free-handle');
  check('one free layer selected: the handle shows, a grid cell selected: none', !!box() && (() => { F.state.symbolSelection = new Set([1]); F.renderSymbolCanvasOnly(); const none = !box(); F.state.symbolSelection = new Set([h]); F.renderSymbolCanvasOnly(); return none; })(), 'handle');
  const ptr = (el, type, x, y, o) => el.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true, pointerId: 1, ...(o || {}) }));
  const drag = async (el, x0, y0, x1, y1, o) => { ptr(el, 'pointerdown', x0, y0, o); await w(20); ptr(window, 'pointermove', x1, y1, o); await w(40); ptr(window, 'pointerup', x1, y1, o); await w(80); };
  const nr = (a, b, e) => Math.abs(a - b) < (e || 1e-3);
  { const r = box().getBoundingClientRect(), f0 = { ...L().free }; await drag(box(), r.left + r.width / 2, r.top + r.height / 2, r.left + r.width / 2 + 60, r.top + r.height / 2);
    check('drag inside: it moves right, not down', L().free.x > f0.x + 0.01 && nr(L().free.y, f0.y) && nr(L().free.w, f0.w), JSON.stringify([f0.x, L().free.x, f0.y, L().free.y])); }
  { const f0 = { ...L().free }, Fr = F.symbolFrame(F.getSymbolGrid()), tl0 = F.freeCorners(F.freeBox(L(), Fr))[0];
    const g = box().querySelectorAll('.fvs-free-handle__grip')[2], r = g.getBoundingClientRect(); await drag(g, r.left + r.width / 2, r.top + r.height / 2, r.left + r.width / 2 + 40, r.top + r.height / 2 + 40);
    const tl1 = F.freeCorners(F.freeBox(L(), Fr))[0];
    check('the bottom-right corner: bigger, the top-left corner stays', L().free.w > f0.w && L().free.h > f0.h && nr(tl0[0], tl1[0], 0.01) && nr(tl0[1], tl1[1], 0.01), JSON.stringify([tl0, tl1])); }
  { const r0 = L().rotation, t = box().querySelectorAll('.fvs-free-handle__turn')[1], r = t.getBoundingClientRect(), b = box().getBoundingClientRect();
    await drag(t, r.left + r.width / 2, r.top + r.height / 2, b.left + b.width / 2, b.top + b.height + 60, { shiftKey: true });
    check('outside a corner: it turns, ⇧ in 15° steps', L().rotation !== r0 && Math.abs(L().rotation % 15) < 1e-6, r0 + ' → ' + L().rotation); }
  { const x0 = L().free.x; document.body.focus(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); await w(60);
    check('→ moves it 1 % of the sheet', nr(L().free.x, x0 + 0.01, 1e-9), x0 + ' → ' + L().free.x); }
  F.renderSymbol(); await w(700);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true })); await w(400);
  check('the handle never reaches the export', !/fvs-free-handle/.test(F.buildSymbolSVG()), 'in export');
  // ── step 3: a photo or an SVG of your own ──
  F.state.symbolCells = F.gridPart(F.state.symbolCells); F.state.symbolSelection.clear(); F.renderSymbol(); await w(100);
  check('Add photo or SVG… is on with a grid', q('btn-symbol-add-photo').getAttribute('aria-disabled') !== 'true', q('btn-symbol-add-photo').getAttribute('aria-label'));
  const svgText = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100"><rect width="100" height="100" fill="#000"/><rect x="100" width="100" height="100" fill="#fff"/></svg>';
  const n0 = F.state.symbolCells.length, inp = q('file-symbol-photo'), dt = new DataTransfer();
  dt.items.add(new File([svgText], 'two.svg', { type: 'image/svg+xml' })); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  for (let k = 0; k < 40 && F.state.symbolCells.length === n0; k++) await w(50);
  const pi = F.state.symbolCells.length - 1, P0 = F.state.symbolCells[pi], Fr = F.symbolFrame(F.getSymbolGrid());
  check('the file becomes a free layer on top, in its own proportion, selected', P0 && P0.source === 'photo' && P0.free && Math.abs(P0.free.w * Fr.w / (P0.free.h * Fr.h) - 2) < 1e-6 && F.state.symbolSelection.has(pi) && F.buildSymbolItems().slice(-1)[0].index === pi, JSON.stringify(P0 && P0.free));
  await w(200); F.renderSymbol(); await w(100);
  const sv = F.buildSymbolSVG();
  check('…drawn in the SVG through the Photo engine', new RegExp('data-cell-index="' + pi + '">[^]*data-ph="').test(sv), 'no photo');
  check('…Normal: the export keeps the SVG as vector', /<svg id="ph\\d+"/.test(F.exportablePhotoSVG(sv, true)), 'not vector');
  check('the panel: the Photo rows; Back to the grid hidden (a photo never goes back, O-159…O-166), Detach off; no Flip', !q('sel-free-photo').hidden && q('btn-sel-attach').hidden && (q('btn-sel-detach').hidden || q('btn-sel-detach').disabled) && q('row-cellprop-flip').hidden, JSON.stringify([q('btn-sel-attach').hidden, q('btn-sel-detach').hidden, q('btn-sel-detach').disabled, q('row-cellprop-flip').hidden, q('sel-grid-hint').textContent]));
  q('seg-sel-photolook').querySelector('[data-look="dither"]').click(); await w(150);
  const dv = F.exportablePhotoSVG(F.buildSymbolSVG(), true), ink = String(F.state.colors[0]).toLowerCase();
  check('Dither: the Palette\\'s inks, as vector paths', F.state.symbolCells[pi].photoLook === 'dither' && dv.toLowerCase().includes('fill="' + ink + '"') && /<g id="ph\\d+"><path/.test(dv), ink);
  check('…its Dot size and Algorithm show', !q('sel-photodot-row').hidden && !q('sel-photoalg-row').hidden, 'hidden');
  { const b = document.createElement('canvas'); b.width = Fr.w; b.height = Fr.h; F.drawSymbolCanvas(b.getContext('2d'));
    const d = b.getContext('2d').getImageData(Math.round(Fr.w * 0.4), Math.round(Fr.h * 0.5), 1, 1).data;
    check('…and in the PNG', d[3] > 0, String([...d])); }
  F.attachFree([pi]);
  check('Back to the grid leaves a photo free', F.state.symbolCells[pi] && F.state.symbolCells[pi].source === 'photo' && F.state.symbolCells[pi].free, F.state.symbolCells.length);
  F.state.symbolSelection = new Set([pi]);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true })); await w(100);
  check('Delete removes it', !F.state.symbolCells.some(c => c.source === 'photo'), F.state.symbolCells.length);
  // ── the Selection as icons (Dec 1, 2026) ──
  { const C2 = F.state.symbolCells; [0, 1].forEach(i => { F.patchCell(C2[i], F.railPatch('element', nm)); C2[i].rotation = i ? 90 : 0; C2[i].flipH = false; });
    F.state.symbolSelection = new Set([0, 1]); F.state.selOpen = true; F.renderSymbolCanvasOnly(); F.renderCellPropertiesPanel(); F.renderSelectionPanel(); await w(100);
    check('title Selection, no count; Detach shown, Back to the grid hidden', q('sel-title').textContent === 'Selection' && !q('btn-sel-detach').hidden && q('btn-sel-attach').hidden, q('sel-title').textContent);
    q('row-cellprop-rotation').querySelector('[data-d="1"]').click(); await w(80);
    check('Rotate clockwise: each cell one step from its own angle', C2[0].rotation === 90 && C2[1].rotation === 180, C2[0].rotation + ',' + C2[1].rotation);
    q('row-cellprop-flip').querySelector('[data-v="h"]').click(); await w(80);
    check('Flip horizontal: every cell, the toggle pressed', C2[0].flipH && C2[1].flipH && q('row-cellprop-flip').querySelector('[data-v="h"]').getAttribute('aria-pressed') === 'true', [C2[0].flipH, C2[1].flipH].join(','));
    check('every command an icon with a name, no frame', [...q('sym-selection-section').querySelectorAll('.fvs-sel-actions button:not([hidden]), #row-sel-order button')].every(b => b.querySelector('svg') && b.getAttribute('aria-label') && getComputedStyle(b).borderTopColor.endsWith(', 0)')), 'frame or name'); }
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS symbol free: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
