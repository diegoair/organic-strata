// Flexible Visual System · 11-symbol-edit — edit in context (Diego, Nov 30, 2026: "direttamente da Symbol … con un doppio
// click aprire quell'element … e modificarlo nel contesto"; plan docs/FVS-IN-CONTEXT.md). A double-click on a Symbol cell
// that holds an Element — or on an empty one — edits it right there: the other cells step back (--dim-opacity), the cell
// gets an ink outline, the panel shows the Element's Shape + Look & place (the same narrowed panel Component Edit's Edit
// shape… uses, .is-ce-shaping) and every edit redraws the cell. Done, Esc, a click on the sheet outside the cell or
// leaving the step ends it; an Element that changed is kept in the Element library (a new entry — Arc ′ — or the one this
// cell's last edit made, while nothing else uses it).
// The panel is the Element step's active Element: it is stashed on entry and put back on exit, and while the mode is on
// the other cells draw with the stashed look (live.appearanceOverride) — the edited cell carries its own (ownAppearance).
// The Element board never snaps the panel on the Symbol step (18-step-boards.js idle()).
// A Component cell (plan step 2): its saved entry is copied into a working copy drawn under its own name (engine/07-library
// setEditComponent — never written), its cells take clicks inside the Symbol cell (an overlay with the cell's own transform),
// the panel is Component Edit's Cell properties on the picked cells (cellPropsHTML('sce-', { component: true })), and Edit
// shape… opens the Element panel on them as in Component Edit. On exit a Component that changed becomes a new library entry
// (‹name› ′ — or the one this Symbol's last edit made, while nothing else uses it) and every cell of this Symbol that drew
// the old one draws it; other Symbols keep the original.
// An ES module of fvs/js/main.js (app.js). Map docs/FVS.md §11.
import { rt } from './rt.js';
import { live, state } from './engine/00-core.js';
import { SEED_ICONS, seedForSnapshot } from './engine/02-seed-ui.js';
import { ELEMENT_LIB, buildComponentItems, getElementAppearance } from './engine/04-appearance.js';
import { LIBRARY, setEditComponent } from './engine/07-library.js';
import { getSymbolGrid, symbolFrame } from './engine/08-symbol-grid.js';
import { buildSymbolItems, symbolSpanLayout } from './engine/09-symbol-render.js';
import { patchCell } from './engine/11-symbol-ui.js';
import { componentUsage, elementInLivePaper } from './engine/15-export-library-view.js';
import { ctrl } from './00-core.js';
import { applyAppearanceToUI, saveElementVariant } from './04-appearance.js';
import { applyElementSnapshot, applySeedToPanel } from './07-library.js';
import { bindCellProps, cellPropsHTML, renderCellPropertiesPanel, renderSymbol, renderSymbolCanvasOnly, syncCellProps } from './11-symbol-ui.js';
import { hooks, provide } from './hooks.js';
provide({ symbolEditOutlineSVG: () => symbolEditOutlineSVG, symbolEditDecorate: () => symbolEditDecorate, exitSymbolEdit: () => exitSymbolEdit });

const clone = o => JSON.parse(JSON.stringify(o));
const SEED_NAME = t => (SEED_ICONS[t] || {}).name || t;
const editable = cell => !!cell && (cell.source === 'seed' || cell.source === 'empty' || (cell.source === 'component' && !!LIBRARY.peek()[cell.componentName]));
const blocks = t => document.querySelectorAll(`.tier-block[data-tier="${t}"]`);

// rt.symbolEdit = { index, kind: 'element' | 'component', before: {seed, app}, wasEmpty, dirty, + for a Component: name, work
// (the working copy), picked (its cells), shaping (Edit shape… open), fit (a Repeat cell drawn as Contain meanwhile) } —
// run time only: a reload leaves the mode.
export const symbolEditing = () => !!rt.symbolEdit;

export function enterSymbolEdit(i) {
  if (rt.symbolEdit || state.activeTier !== 'symbol' || !getSymbolGrid()) return false;
  const cell = state.symbolCells[i];
  if (!editable(cell)) return false;
  if (cell.locked) { Organica.notice('This cell is locked — clear Lock cell in Cell properties to edit it', { kind: 'info' }); return false; }
  const before = { seed: clone(seedForSnapshot()), app: clone(getElementAppearance()) };
  const comp = cell.source === 'component';
  rt.symbolEdit = { index: i, kind: comp ? 'component' : 'element', before, wasEmpty: cell.source === 'empty', dirty: false };
  if (comp) {
    const E = rt.symbolEdit;
    E.name = cell.componentName; E.work = clone(LIBRARY.peek()[E.name]); E.picked = new Set(); E.shaping = false;
    setEditComponent(E.name, E.work);
    if (cell.fitMode === 'repeat') { E.fit = 'repeat'; cell.fitMode = 'contain'; }   // its cells one to one while editing (O3)
  } else if (cell.source === 'seed') {
    // the cell's own Element into the panel; an empty cell starts from the Element being edited on the Element step
    applyElementSnapshot(cell.seedParams ? clone(cell.seedParams) : { ...before.seed, type: cell.seedType }, { ...before.app, ...(cell.ownAppearance || {}), ...(cell.appearancePatch || {}) });
  }
  live.appearanceOverride = before.app;   // the other cells keep the Element's look while the panel is this cell's
  state.symbolSelection = new Set([i]);
  if (hooks.selectionTouched) hooks.selectionTouched(i);
  blocks('symbol').forEach(b => b.classList.remove('active'));
  if (comp) showSceProps(); else showShaping();
  ctrl('fb-symbol-actions').hidden = true; ctrl('fb-symbol-edit-actions').hidden = false;
  // the state line (DS REVIEW, Nov 30, 2026): what is edited, and how to finish — announced
  const what = comp ? cell.componentName : cell.source === 'seed' ? (cell.elementName || SEED_NAME(cell.seedType)) : 'New element';
  ctrl('symbol-edit-state').textContent = `${what} · editing — Esc or click outside to finish`;
  ctrl('symbol-edit-state-section').hidden = false;
  renderSymbolCanvasOnly();
  return true;
}
// The panel: the Element block narrowed to the shape and its look (fvs.css .is-ce-shaping), or — a Component — its cells'
// properties
function showShaping() {
  ctrl('sce-cell-section').hidden = true;
  blocks('element').forEach(b => b.classList.add('active', 'is-ce-shaping'));
}
function showSceProps() {
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  ctrl('sce-cell-section').hidden = false;
  syncSceProps();
}

// Every edit in the Element panel goes to the edited cell — or, a Component's Edit shape…, to its picked cells (bubble
// phase: the control's own handler has run).
function liveBind(e) {
  const E = rt.symbolEdit;
  if (!E || !e.target.closest('.tier-block[data-tier="element"]') || (E.kind === 'component' && !E.shaping)) return;
  const cell = state.symbolCells[E.index];
  if (!cell) return;
  const prev = live.appearanceOverride;
  live.appearanceOverride = null;   // the panel as it reads
  const sp = clone(seedForSnapshot()), app = { ...getElementAppearance() };
  live.appearanceOverride = prev;
  if (E.kind === 'component') {
    E.picked.forEach(k => {
      const c = E.work.component.cells[k];
      if (!c || c.locked) return;
      c.content = { source: 'seed', seedType: sp.type, seedParams: clone(sp), appearance: { ...app } };
      delete c.empty;
    });
    E.dirty = true;
    renderSymbolCanvasOnly();
    return;
  }
  const base = E.wasEmpty && !E.dirty ? { rotation: 0, flipH: false, flipV: false, fitMode: live.contentOverlayFit, scale: 1, padding: 0, pad: null, anchorX: 0, anchorY: 0, color: null, ownColors: null, ownShades: null, ownPaper: null, colourway: null } : {};
  if (patchCell(cell, { ...base, source: 'seed', seedType: sp.type, seedParams: sp, ownAppearance: app, appearancePatch: null })) E.dirty = true;
  renderSymbolCanvasOnly();
}
ctrl('panel').addEventListener('input', liveBind);
ctrl('panel').addEventListener('change', liveBind);

// The Element as edited, into the Element library: the entry this cell's last edit made (when no Paper uses it), else a
// new one — the Element it came from + ′ (saveElementVariant adds ′ to a taken name), or "‹shape› ‹time›".
function keepInLibrary(cell) {
  const all = ELEMENT_LIB.read(), own = cell.elementName && cell.elementMadeHere && all[cell.elementName] && !elementInLivePaper(cell.elementName) ? cell.elementName : null;
  if (own) { delete all[own]; ELEMENT_LIB.write(all); }
  const prevColors = state.colors;
  if (cell.ownColors && cell.ownColors.length) state.colors = cell.ownColors.slice();   // the entry keeps the cell's own inks
  let name = null;
  try { name = saveElementVariant(0, false, false, '0°', own || cell.elementName || undefined); } finally { state.colors = prevColors; }
  if (name) { cell.elementName = name; cell.elementMadeHere = true; }
  return name;
}

// The Component as edited, into the library: the entry this Symbol's last edit made (when nothing outside this Symbol
// uses it), else a new one, ‹name› ′. Every cell of this Symbol that drew the old one draws it (O4: other Symbols keep it).
function keepComponent(E) {
  const cell = state.symbolCells[E.index], all = LIBRARY.read(), u = componentUsage(E.name);
  const own = cell && cell.componentMadeHere && all[E.name] && u.total === u.cells ? E.name : null;
  let name = own;
  if (!name) { name = E.name + ' ′'; while (all[name]) name += '′'; }
  all[name] = { ...clone(E.work), savedAt: new Date().toISOString() };
  if (LIBRARY.write(all) === false) return null;
  state.symbolCells.forEach(c => { if (c && c.source === 'component' && c.componentName === E.name) { c.componentName = name; c.componentMadeHere = true; } });
  if (hooks.renderLibraryRail) hooks.renderLibraryRail();
  if (hooks.renderLibrary) hooks.renderLibrary();
  return name;
}

export function exitSymbolEdit() {
  const E = rt.symbolEdit;
  if (!E) return;
  const cell = state.symbolCells[E.index];
  live.appearanceOverride = null;   // the panel reads as itself for the save
  if (E.kind === 'component') { setEditComponent(null); if (cell && E.fit) cell.fitMode = E.fit; }
  const name = !E.dirty || !cell ? null : E.kind === 'component' ? keepComponent(E) : cell.source === 'seed' ? keepInLibrary(cell) : null;
  applySeedToPanel(E.before.seed);   // the Element step's Element, as it was
  applyAppearanceToUI(E.before.app);
  rt.symbolEdit = null;
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  ctrl('sce-cell-section').hidden = true;
  if (state.activeTier === 'symbol') {
    blocks('symbol').forEach(b => b.classList.add('active'));
    ctrl('fb-symbol-actions').hidden = false;
  } else blocks(state.activeTier).forEach(b => b.classList.add('active'));
  ctrl('fb-symbol-edit-actions').hidden = true;
  ctrl('symbol-edit-state-section').hidden = true; ctrl('symbol-edit-state').textContent = '';
  if (state.activeTier === 'symbol') { renderSymbol(); renderCellPropertiesPanel(); }
  if (name) Organica.notice(E.kind === 'component' ? `Saved to the Library as ${name}; this Symbol uses it now` : `Saved to the Library as ${name}`, { kind: 'info' });
}

// ── A Component's cells: picked on the sheet, edited with Component Edit's Cell properties ─────────────────────────────
const sceCells = () => (rt.symbolEdit && rt.symbolEdit.work ? rt.symbolEdit.work.component.cells : []);
const scePicked = () => (rt.symbolEdit && rt.symbolEdit.picked ? [...rt.symbolEdit.picked].filter(k => sceCells()[k]) : []);
function sceView(c) {   // what the Cell properties block reads, from a Component cell (as 18-step-boards.js ceView)
  const sd = (rt.symbolEdit && rt.symbolEdit.work.seed) || {};
  return { ...c, source: c.empty ? 'empty' : 'seed', seedType: c.content ? c.content.seedType : sd.type, seedParams: c.content ? c.content.seedParams : undefined };
}
function scePatch(c, patch) {
  const p = typeof patch === 'function' ? patch(sceView(c)) : patch;
  for (const [k, v] of Object.entries(p)) {
    if (k === 'seedType' || k === 'source') continue;
    if (k === 'seedParams') { if (v === undefined) { delete c.content; delete c.empty; } continue; }   // Default = the Component's own Element
    if (v == null || (v === false && k === 'locked')) delete c[k]; else c[k] = v;
  }
}
function sceEditShape() {
  const E = rt.symbolEdit, ks = scePicked();
  if (!E || !ks.length) return;
  const c = sceCells()[Math.min(...ks)];
  live.appearanceOverride = null;
  applyElementSnapshot(c.content ? clone(c.content.seedParams) : clone(E.work.seed), (c.content && c.content.appearance) || E.work.appearance);
  live.appearanceOverride = E.before.app;
  E.shaping = true;
  showShaping();
  renderSymbolCanvasOnly();
}
const SCE_CELLS = {
  count: () => scePicked().length,
  first: () => sceView(sceCells()[Math.min(...scePicked())]),
  colors: () => (rt.symbolEdit && rt.symbolEdit.work.colors) || state.colors,
  apply: patch => {
    const E = rt.symbolEdit;
    if (!E) return;
    const lockOnly = patch && typeof patch === 'object' && 'locked' in patch;
    scePicked().forEach(k => { const c = sceCells()[k]; if (c && (!c.locked || lockOnly)) scePatch(c, patch); });
    E.dirty = true;
    renderSymbolCanvasOnly();
  },
  refresh: () => syncSceProps(),
  overflow: () => false,
  editShape: () => sceEditShape(),
  lock: true,
};
ctrl('sce-cell-props').innerHTML = cellPropsHTML('sce-', { component: true });
bindCellProps('sce-', SCE_CELLS);
function syncSceProps() {
  const n = scePicked().length;
  ctrl('sce-cell-empty').hidden = n > 0;
  ctrl('sce-cell-props').hidden = n === 0;
  if (!n) return;
  syncCellProps('sce-', SCE_CELLS);
  const f = sceCells()[Math.min(...scePicked())], deg = ((Math.round(f.rotation || 0) + 180) % 360 + 360) % 360 - 180;
  ctrl('sce-rg-cellprop-rotdeg').value = deg; ctrl('sce-v-cellprop-rotdeg').textContent = deg;
  ctrl('sce-btn-cellprop-fliph').setAttribute('aria-pressed', String(!!f.flipH));
  ctrl('sce-btn-cellprop-flipv').setAttribute('aria-pressed', String(!!f.flipV));
  ctrl('sce-row-cellprop-scale').hidden = false;
  ctrl('sce-row-cellprop-seedparams').hidden = !!f.empty;
  const sq = !!(rt.symbolEdit.work.grid && rt.symbolEdit.work.grid.kind === 'square');   // Move: square cells, as Component Edit
  ['move-x', 'move-y'].forEach(k => { const r = ctrl('sce-row-cellprop-' + k); if (r) r.hidden = !sq; });
  const o = ctrl('sce-row-cellprop-order'); if (o) o.hidden = true;   // the cells' order stays the Component step's
}
// A press on the sheet while editing (11-symbol-ui.js mousedown): a cell of the edited Component picks it (⌘ / Shift adds),
// and brings its properties back from Edit shape…; outside the edited Symbol cell the edit ends.
export function symbolEditPress(e) {
  const E = rt.symbolEdit;
  if (!E) return;
  const inner = e.target.closest && e.target.closest('[data-inner-index]');
  if (inner && E.kind === 'component') {
    const k = parseInt(inner.getAttribute('data-inner-index'), 10);
    if (e.metaKey || e.ctrlKey || e.shiftKey) { if (E.picked.has(k) && E.picked.size > 1) E.picked.delete(k); else E.picked.add(k); }
    else E.picked = new Set([k]);
    if (E.shaping) { E.shaping = false; showSceProps(); } else syncSceProps();
    renderSymbolCanvasOnly();
    return;
  }
  const hit = e.target.closest && e.target.closest('[data-cell-index]');
  if (!hit || parseInt(hit.getAttribute('data-cell-index'), 10) !== E.index) exitSymbolEdit();
}

// The edited cell's outline (an overlay of the preview, never in the export) — as the selection's, in ink.
export function symbolEditOutlineSVG() {
  const E = rt.symbolEdit, grid = getSymbolGrid();
  if (!E || !grid) return '';
  const F = symbolFrame(grid), L = symbolSpanLayout(grid, state.symbolCells), c0 = grid.cells[E.index];
  if (!c0) return '';
  const c = L.region[E.index] ? L.region[E.index].raw : c0;
  const shape = grid.cellShape === 'polygon'
    ? `<polygon points="${c.points.map(p => `${F.X(p[0]).toFixed(2)},${F.Y(p[1]).toFixed(2)}`).join(' ')}"/>`
    : `<rect x="${F.X(c.x).toFixed(2)}" y="${F.Y(c.y).toFixed(2)}" width="${c.width.toFixed(2)}" height="${c.height.toFixed(2)}"/>`;
  return `<g class="sym-cell-edit-outline">${shape}</g>` + (E.kind === 'component' ? innerHitsSVG(E) : '');
}
// The edited Component's cells as hit shapes, under the Symbol cell's own transform (as the drawing: translate · rotate ·
// scale · the nested box's centre) — a picked one outlined in ink.
function innerHitsSVG(E) {
  const it = buildSymbolItems().find(x => x.index === E.index && x.type === 'component');
  if (!it || it.aligned || it.region) return '';
  const items = buildComponentItems({ cells: E.work.component.cells }, E.work.grid), hx = it.nestedW / 2, hy = it.nestedH / 2;
  const tf = `translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${it.scaleX.toFixed(4)},${it.scaleY.toFixed(4)}) translate(${(-hx).toFixed(2)},${(-hy).toFixed(2)})`;
  const hits = items.map((ni, k) => {
    const cls = 'sce-inner' + (E.picked.has(k) ? ' is-picked' : '');
    if (ni.poly) return `<polygon class="${cls}" data-inner-index="${k}" points="${ni.poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}"/>`;
    const w = ni.cellW || ni.cellSize, h = ni.cellH || ni.cellSize;
    return `<rect class="${cls}" data-inner-index="${k}" x="${(hx + ni.cx + (ni.ox || 0) - w / 2).toFixed(2)}" y="${(hy + ni.cy + (ni.oy || 0) - h / 2).toFixed(2)}" width="${w}" height="${h}"/>`;
  }).join('');
  return `<g class="sce-inner-hits" transform="${tf}">${hits}</g>`;
}
// After each draw: the sheet knows it is in the mode, the edited cell's groups are marked (the others dim — fvs.css).
export function symbolEditDecorate(frame) {
  const E = rt.symbolEdit;
  frame.classList.toggle('is-cell-editing', !!E);
  if (!E) return;
  if (!state.symbolCells[E.index]) { requestAnimationFrame(exitSymbolEdit); return; }   // another Symbol came in
  frame.querySelectorAll(`[data-cell-index="${E.index}"]`).forEach(g => g.classList.add('is-cell-edit'));
}

// Gestures (11-symbol-ui.js bindSymbolCanvasSelection calls these: its mouseup redraws the sheet, so no click / dblclick
// ever reaches the frame): a double press on a cell enters (e.detail === 2); a press on the sheet outside the edited
// cell ends it, as do Esc and Done.
provide({ enterSymbolEdit: () => enterSymbolEdit, symbolEditPress: () => symbolEditPress });
document.addEventListener('keydown', e => {
  if (!rt.symbolEdit) return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (e.key === 'Escape' && !(t && t.closest && t.closest('.org-modal'))) { e.preventDefault(); e.stopImmediatePropagation(); exitSymbolEdit(); return; }
  // the Symbol's Undo and Delete wait until the edit ends (the panel is the cell's while it lasts)
  if (!typing && ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' || e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
ctrl('btn-symbol-edit-done').addEventListener('click', exitSymbolEdit);

// ── Look (plan step 3, Nov 30, 2026): the selected cells' Style and stroke width without the mode, on their own copy
// (cell.appearancePatch, drawn over the Element's or the Component's own look — engine/09-symbol-render.js); "As drawn"
// takes it off. Edit shape… opens the one selected cell in context (the Shape sliders are there).
const lookCells = () => [...state.symbolSelection].map(i => state.symbolCells[i]).filter(c => c && !c.locked && (c.source === 'seed' || c.source === 'component'));
export function syncSelLook() {
  const cs = lookCells(), sel = ctrl('sel-cell-style'), rg = ctrl('rg-cell-strokew');
  const shared = fn => (cs.length && cs.every(c => fn(c) === fn(cs[0])) ? fn(cs[0]) : null);
  const st = shared(c => (c.appearancePatch && c.appearancePatch.fillMode) || ''), w = shared(c => (c.appearancePatch && c.appearancePatch.strokeW) || null);
  sel.disabled = rg.disabled = !cs.length;
  sel.value = st == null ? (cs.length ? '__mixed' : '') : st;   // a mixed selection says so (as FVS's other Mixed fields)
  ctrl('row-cell-strokew').hidden = st !== 'stroke';
  if (w != null) { rg.value = w; ctrl('v-cell-strokew').textContent = w; }
  const one = state.symbolSelection.size === 1 ? [...state.symbolSelection][0] : -1, b = ctrl('btn-cell-editshape');
  const ok = one >= 0 && editable(state.symbolCells[one]) && !state.symbolCells[one].locked;
  b.disabled = !ok;
}
function patchLook(p) {
  lookCells().forEach(c => {
    const a = { ...(c.appearancePatch || {}), ...p };
    Object.keys(a).forEach(k => { if (a[k] == null) delete a[k]; });
    if (a.fillMode !== 'stroke') delete a.strokeW;
    c.appearancePatch = Object.keys(a).length ? a : null;
  });
  renderSymbolCanvasOnly(); syncSelLook();
}
ctrl('sel-cell-style').addEventListener('change', e => patchLook({ fillMode: e.target.value || null, ...(e.target.value === 'stroke' ? { strokeW: parseInt(ctrl('rg-cell-strokew').value, 10) } : {}) }));
ctrl('rg-cell-strokew').addEventListener('input', e => { ctrl('v-cell-strokew').textContent = e.target.value; patchLook({ strokeW: parseInt(e.target.value, 10) }); });
ctrl('btn-cell-editshape').addEventListener('click', () => { if (state.symbolSelection.size === 1) enterSymbolEdit([...state.symbolSelection][0]); });
provide({ syncSelLook: () => syncSelLook });
// the page closing mid-edit: the edit is kept as on Done (and a Repeat cell drawn as Contain meanwhile gets its Fit back)
window.addEventListener('pagehide', () => { if (rt.symbolEdit) exitSymbolEdit(); });
