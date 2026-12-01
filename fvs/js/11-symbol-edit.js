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
import { cellOwnInks, live, state } from './engine/00-core.js';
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

// ── Apply to (Diego, Dec 1, 2026): where an edit of a cell's Element / Component goes — This cell (default), Selection (the
// cells selected when the panel opened, shown with more than one) or Every use (every cell of this Symbol with that Element
// / Component; other Symbols never change). The session X is rt.symbolEdit (one cell, or a Component's selection) or
// rt.symbolBind (Element cells): X.press (the cell double-pressed), X.selCells, X.uses (indices), X.orig (the cells as
// they were, Element sessions), X.scope. The choice can change while editing: the preview follows. Run time only.
const sameElement = (a, b) => !!a && !!b && a.source === 'seed' && b.source === 'seed'
  && (a.elementName ? a.elementName === b.elementName : !b.elementName && a.seedType === b.seedType && JSON.stringify(a.seedParams || null) === JSON.stringify(b.seedParams || null));
function elementUses(from) {
  const C = state.symbolCells, out = new Set();
  from.forEach(j => C.forEach((c, i) => { if (c && !c.locked && sameElement(C[j], c)) out.add(i); }));
  return [...out].sort((a, b) => a - b);
}
function scopeTargets(X) {
  const t = X.scope === 'uses' ? X.uses.concat(X.selCells || []) : X.scope === 'selection' && X.selCells ? X.selCells : [X.press];
  return new Set(t.filter(i => { const c = state.symbolCells[i]; return c && !c.locked; }).concat([X.press]));
}
function scopeSession(X, press, sel, uses) {
  X.press = press; X.selCells = sel && sel.length > 1 ? sel.slice() : null; X.uses = uses; X.scope = X.selCells ? 'selection' : 'cell';
  if (X.kind !== 'component') { X.orig = new Map(); new Set([...uses, ...(X.selCells || []), press]).forEach(i => X.orig.set(i, clone(state.symbolCells[i]))); }
}
const scopeSession$ = () => rt.symbolEdit || rt.symbolBind;
function syncScopeUI() {
  const X = scopeSession$(), row = ctrl('row-edit-scope');
  const sel = !!(X && X.selCells), others = X ? X.uses.filter(i => i !== X.press).length : 0;
  row.hidden = !X || !!X.wasEmpty || (!sel && !others);
  if (row.hidden) return;
  const name = X.kind === 'component' ? X.name : (state.symbolCells[X.press] && (state.symbolCells[X.press].elementName || SEED_NAME(state.symbolCells[X.press].seedType))) || '';
  row.querySelectorAll('[data-scope]').forEach(b => {
    const v = b.dataset.scope, on = v === X.scope;
    b.hidden = (v === 'selection' && !sel) || (v === 'uses' && X.uses.length <= (X.selCells || [X.press]).length && !X.uses.some(i => !(X.selCells || [X.press]).includes(i)));
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    if (v === 'uses') b.setAttribute('aria-label', name ? `Every use — every cell of this Symbol with ${name}` : 'Every use — every cell of this Symbol that uses it');
  });
}
// the Element panel as it reads (the other cells' look override set aside)
const panelNow = () => { const prev = live.appearanceOverride; live.appearanceOverride = null; const r = { sp: clone(seedForSnapshot()), app: { ...getElementAppearance() } }; live.appearanceOverride = prev; return r; };
// One Element cell's edit onto the other targets (E, one cell): its shape and look, as the edited cell has them
function spreadElement(E) {
  const T = scopeTargets(E), src = state.symbolCells[E.press];
  E.orig.forEach((o, i) => { if (i !== E.press && !T.has(i)) state.symbolCells[i] = clone(o); });
  if (!E.dirty || !src) return;
  T.forEach(i => { if (i === E.press) return; const c = state.symbolCells[i]; if (!c || c.locked) return;
    patchCell(c, { source: 'seed', seedType: src.seedType, seedParams: clone(src.seedParams), ownAppearance: { ...(src.ownAppearance || {}) }, appearancePatch: null, ...(src.ownShades ? { ownShades: clone(src.ownShades) } : {}) }); });
}
// A Component: the targets draw the working copy under E.tmp — its own entry when every cell that uses it is a target and
// nothing outside this Symbol uses it, else the new name reserved on entry (‹name› ′) —, the others keep the saved one
function retargetComponent(E) {
  const T = scopeTargets(E);
  E.tmp = E.ownOk && E.uses.every(i => T.has(i)) ? E.name : E.newName;
  setEditComponent(E.tmp, E.work);
  E.uses.forEach(i => { const c = state.symbolCells[i]; if (c && c.source === 'component') c.componentName = T.has(i) ? E.tmp : E.name; });
}
function bindTargets(B) {
  const T = [...scopeTargets(B)].sort((a, b) => a - b);
  B.orig.forEach((o, i) => { if (!T.includes(i)) state.symbolCells[i] = clone(o); });
  B.cells = T;
  T.forEach(i => applyBound(B, i));
}
ctrl('seg-edit-scope').addEventListener('click', e => {
  const b = e.target.closest('[data-scope]'), X = scopeSession$();
  if (!b || !X || X.scope === b.dataset.scope) return;
  X.scope = b.dataset.scope;
  if (X === rt.symbolEdit) { if (X.kind === 'component') retargetComponent(X); else spreadElement(X); }
  else bindTargets(X);
  syncScopeUI();
  renderSymbolCanvasOnly();
});

// rt.symbolEdit = { index, kind: 'element' | 'component', before: {seed, app}, wasEmpty, dirty, + for a Component: name, work
// (the working copy), picked (its cells), shaping (Edit shape… open), fit (a Repeat cell drawn as Contain meanwhile) } —
// run time only: a reload leaves the mode.
export const symbolEditing = () => !!rt.symbolEdit;

export function enterSymbolEdit(i, opts) {
  const soft = !!(opts && opts.soft);   // a Component cell selected (Nov 30, 2026): its panel on the selection — no dim, no Done
  if (rt.symbolEdit || state.activeTier !== 'symbol' || !getSymbolGrid()) return false;
  const cell = state.symbolCells[i];
  if (!editable(cell)) return false;
  if (cell.locked) { Organica.notice('This cell is locked — clear Lock cell in Cell properties to edit it', { kind: 'info' }); return false; }
  unbindSelection();   // the selection's panel gives way to the mode (the panel back to the Element step's first)
  const before = { seed: clone(seedForSnapshot()), app: clone(getElementAppearance()) };
  const comp = cell.source === 'component';
  if (soft && !comp) return false;
  rt.symbolEdit = { index: i, kind: comp ? 'component' : 'element', before, wasEmpty: cell.source === 'empty', dirty: false, soft };
  if (comp) {
    const E = rt.symbolEdit;
    E.name = cell.componentName; E.work = clone(LIBRARY.peek()[E.name]); E.picked = new Set(); E.shaping = false;
    const uses = state.symbolCells.map((c, k) => (c && c.source === 'component' && c.componentName === E.name ? k : -1)).filter(k => k >= 0);
    E.ownOk = !!cell.componentMadeHere && componentUsage(E.name).total === uses.length;   // nothing outside this Symbol uses it
    const all = LIBRARY.peek(); E.newName = E.name + ' ′'; while (all[E.newName]) E.newName += '′';
    scopeSession(E, i, soft ? [...state.symbolSelection].sort((a, b) => a - b) : null, uses);
    retargetComponent(E);
    if (cell.fitMode === 'repeat') { E.fit = 'repeat'; cell.fitMode = 'contain'; }   // its cells one to one while editing (O3)
  } else {
    scopeSession(rt.symbolEdit, i, null, cell.source === 'seed' ? elementUses([i]) : [i]);
  }
  if (cell.source === 'seed') {
    // the cell's own Element into the panel; an empty cell starts from the Element being edited on the Element step
    applyElementSnapshot(cell.seedParams ? clone(cell.seedParams) : { ...before.seed, type: cell.seedType }, { ...before.app, ...(cell.ownAppearance || {}), ...(cell.appearancePatch || {}) });
  }
  live.appearanceOverride = before.app;   // the other cells keep the Element's look while the panel is this cell's
  if (!soft) {
    state.symbolSelection = new Set([i]);
    if (hooks.selectionTouched) hooks.selectionTouched(i);
    blocks('symbol').forEach(b => b.classList.remove('active'));
  }
  if (comp) showSceProps(); else { showShaping(); syncCellShade([i]); }
  if (!soft) { ctrl('fb-symbol-actions').hidden = true; ctrl('fb-symbol-edit-actions').hidden = false; }
  // the state line (DS REVIEW, Nov 30, 2026): what is edited, and how to finish — announced
  const what = comp ? cell.componentName : cell.source === 'seed' ? (cell.elementName || SEED_NAME(cell.seedType)) : 'New element';
  const n = state.symbolSelection.size;
  ctrl('symbol-edit-state').textContent = soft ? `${what}${n > 1 ? ` · ${n} cells` : ''}` : `${what} · editing — Esc or click outside to finish`;
  if (soft) ctrl('panel').scrollTop = 0;
  ctrl('symbol-edit-state-section').hidden = false;
  syncScopeUI();
  renderSymbolCanvasOnly();
  return true;
}
// The panel: the Element block narrowed to the shape and its look (fvs.css .is-ce-shaping), or — a Component — its cells'
// properties
function showShaping() {
  // a Component in context (Diego, Dec 1, 2026: a cell of it picked opens the Element column): its Cell properties stay
  // above the Element panel — one panel for the picked cells; elsewhere (an Element cell) the Element panel alone
  const E = rt.symbolEdit, comp = !!E && E.kind === 'component';
  ctrl('sce-cell-section').hidden = !comp;
  if (comp) { syncSceProps(); ctrl('sce-btn-cellprop-editshape').hidden = true; }   // its shape is the Element panel below now (Default stays)
  blocks('element').forEach(b => b.classList.add('active', 'is-ce-shaping'));
}
function showSceProps() {
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  ctrl('sce-cell-section').hidden = false;
  ctrl('sce-btn-cellprop-editshape').hidden = false;
  syncSceProps();
}

// Every edit in the Element panel goes to the edited cell — or, a Component's Edit shape…, to its picked cells (bubble
// phase: the control's own handler has run).
function liveBind(e) {
  const E = rt.symbolEdit;
  if (!E && rt.symbolBind && e.target.closest('.tier-block[data-tier="element"]')) { bindEdit(); return; }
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
  spreadElement(E);   // Apply to: the other target cells take it too
  renderSymbolCanvasOnly();
}
ctrl('panel').addEventListener('input', liveBind);
ctrl('panel').addEventListener('change', liveBind);

// The Element as edited, into the Element library: the entry this cell's last edit made (when no Paper uses it), else a
// new one — the Element it came from + ′ (saveElementVariant adds ′ to a taken name), or "‹shape› ‹time›".
function keepInLibrary(cell, mayOverwrite = true) {
  const all = ELEMENT_LIB.read(), own = mayOverwrite && cell.elementName && cell.elementMadeHere && all[cell.elementName] && !elementInLivePaper(cell.elementName) ? cell.elementName : null;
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
  const all = LIBRARY.read(), name = E.tmp, T = scopeTargets(E);
  all[name] = { ...clone(E.work), savedAt: new Date().toISOString() };
  if (LIBRARY.write(all) === false) { E.uses.forEach(i => { const c = state.symbolCells[i]; if (c && c.source === 'component') c.componentName = E.name; }); return null; }
  T.forEach(i => { const c = state.symbolCells[i]; if (c && c.source === 'component' && c.componentName === name) c.componentMadeHere = true; });
  if (hooks.renderLibraryRail) hooks.renderLibraryRail();
  if (hooks.renderLibrary) hooks.renderLibrary();
  return name;
}

export function exitSymbolEdit(opts) {
  const E = rt.symbolEdit, leaving = !!(opts && (opts.leaving || opts.quiet));
  if (opts && opts.leaving) rt.symbolBindArm = null;   // another step: the next selection opens no panel until a double press   // quiet: the selection is changing — its own redraw follows   // leaving: another step comes (12-shell setTier) — nothing binds again
  if (!E) { unbindSelection(); return; }   // leaving the step: the selection's panel lets go too
  const cell = state.symbolCells[E.index];
  live.appearanceOverride = null;   // the panel reads as itself for the save
  if (E.kind === 'component') { setEditComponent(null); if (cell && E.fit) cell.fitMode = E.fit; }
  const T = scopeTargets(E);
  if (E.kind === 'component' && !E.dirty) E.uses.forEach(i => { const c = state.symbolCells[i]; if (c && c.source === 'component') c.componentName = E.name; });   // nothing changed: every cell back on the saved one
  const allUses = E.uses.every(i => T.has(i));
  const name = !E.dirty || !cell ? null : E.kind === 'component' ? keepComponent(E) : cell.source === 'seed' ? keepInLibrary(cell, allUses) : null;
  if (name && E.kind !== 'component') T.forEach(i => { const c = state.symbolCells[i]; if (c && i !== E.press && c.source === 'seed') { c.elementName = name; c.elementMadeHere = true; } });
  ctrl('row-edit-scope').hidden = true;
  applySeedToPanel(E.before.seed);   // the Element step's Element, as it was
  applyAppearanceToUI(E.before.app);
  rt.symbolEdit = null;
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  ctrl('sce-cell-section').hidden = true; ctrl('cell-shade').hidden = true;
  if (state.activeTier === 'symbol') {
    blocks('symbol').forEach(b => b.classList.add('active'));
    ctrl('fb-symbol-actions').hidden = false;
  } else blocks(state.activeTier).forEach(b => b.classList.add('active'));
  ctrl('fb-symbol-edit-actions').hidden = true;
  ctrl('symbol-edit-state-section').hidden = true; ctrl('symbol-edit-state').textContent = '';
  // Done / Esc / a press outside (Diego, Dec 1, 2026: the column is the Element's only while an Element is selected or
  // edited): the edited cell is let go, so the Symbol's own panel is back — it no longer stays selected with the Element panel
  if (!E.soft && !leaving) { state.symbolSelection = new Set(); if (hooks.selectionTouched) hooks.selectionTouched(null); }
  if (state.activeTier === 'symbol' && !leaving) { renderSymbol(); renderCellPropertiesPanel(); }
  if (name) Organica.notice(E.uses.length <= 1 ? `Saved to the Library as ${name}` : allUses ? `Saved to the Library as ${name}; this Symbol uses it now` : `Saved to the Library as ${name}; ${T.size} ${T.size === 1 ? 'cell uses' : 'cells use'} it`, { kind: 'info' });   // the same message for an Element and a Component (DS REVIEW)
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
  if (!E) return false;
  const inner = e.target.closest && e.target.closest('[data-inner-index]');
  if (inner && E.kind === 'component') {
    const k = parseInt(inner.getAttribute('data-inner-index'), 10);
    if (e.metaKey || e.ctrlKey || e.shiftKey) { if (E.picked.has(k) && E.picked.size > 1) E.picked.delete(k); else E.picked.add(k); }
    else E.picked = new Set([k]);
    sceEditShape();   // the picked cell's own shape in the Element panel at once (Dec 1, 2026), its Cell properties above
    return true;
  }
  const hit = e.target.closest && e.target.closest('[data-cell-index]'), own = !!hit && parseInt(hit.getAttribute('data-cell-index'), 10) === E.index;
  if (E.soft) { if (!own) exitSymbolEdit({ quiet: true }); return false; }   // a selected Component: the press goes on selecting
  if (!own) exitSymbolEdit();
  return true;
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
  frame.classList.toggle('is-cell-editing', !!E && !E.soft);   // a selected Component (soft): no dim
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
  if (rt.symbolEdit.soft) return;   // a selected Component: the keys stay the selection's (Esc closes its section, ⌘Z its Undo)
  if (e.key === 'Escape' && !(t && t.closest && t.closest('.org-modal'))) { e.preventDefault(); e.stopImmediatePropagation(); exitSymbolEdit(); return; }
  // the Symbol's Undo and Delete wait until the edit ends (the panel is the cell's while it lasts)
  if (!typing && ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' || e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
ctrl('btn-symbol-edit-done').addEventListener('click', () => exitSymbolEdit());

// ── Look (plan step 3, Nov 30, 2026): the selected cells' Style and stroke width without the mode, on their own copy
// (cell.appearancePatch, drawn over the Element's or the Component's own look — engine/09-symbol-render.js); "As drawn"
// takes it off. Edit shape… opens the one selected cell in context (the Shape sliders are there).
const lookCells = () => [...state.symbolSelection].map(i => state.symbolCells[i]).filter(c => c && !c.locked && (c.source === 'seed' || c.source === 'component'));
export function syncSelLook() {
  const cs = lookCells(), sel = ctrl('sel-cell-style'), rg = ctrl('rg-cell-strokew');
  const shared = fn => (cs.length && cs.every(c => fn(c) === fn(cs[0])) ? fn(cs[0]) : null);
  const st = shared(c => (c.appearancePatch && c.appearancePatch.fillMode) || ''), w = shared(c => (c.appearancePatch && c.appearancePatch.strokeW) || null);
  sel.disabled = rg.disabled = !cs.length;
  sel.closest('.ctrl-row').hidden = !!rt.symbolBind;   // Element cells: the Element panel's own Style shows (bound below)
  sel.value = st == null ? (cs.length ? '__mixed' : '') : st;   // a mixed selection says so (as FVS's other Mixed fields)
  ctrl('row-cell-strokew').hidden = st !== 'stroke' || !!rt.symbolBind;
  if (w != null) { rg.value = w; ctrl('v-cell-strokew').textContent = w; }
  const one = state.symbolSelection.size === 1 ? [...state.symbolSelection][0] : -1, b = ctrl('btn-cell-editshape');
  const ok = one >= 0 && editable(state.symbolCells[one]) && !state.symbolCells[one].locked && !(rt.symbolEdit && !rt.symbolEdit.soft);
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
ctrl('btn-cell-editshape').addEventListener('click', () => {
  if (state.symbolSelection.size !== 1) return;
  if (rt.symbolEdit && rt.symbolEdit.soft) exitSymbolEdit({ quiet: true });   // a selected Component: its panel becomes the full mode
  enterSymbolEdit([...state.symbolSelection][0]);
});
provide({ syncSelLook: () => syncSelLook });
// the page closing mid-edit: the edit is kept as on Done (and a Repeat cell drawn as Contain meanwhile gets its Fit back)
window.addEventListener('pagehide', () => { if (rt.symbolEdit) exitSymbolEdit({ leaving: true }); });

// ── The Element panel on the selection (Diego, Nov 30, 2026: "porta i controlli proprio come li abbiamo su element") ─────
// Selected cells that all hold an Element bring the Element panel (Shape · Look & place, narrowed as Edit shape…'s) and
// their own Gradient + Shadow: the first cell's settings show, and an edit changes only what was touched on every selected
// cell (Sweep on three arcs: their Sweep, nothing else). No dim, no Done, nothing saved to the library — the cells' own
// copies, kept with the board. The panel goes back to the Element step's Element when the selection is no longer that,
// the mode opens, or the step changes.
// rt.symbolBind = { key, cells, before: {seed, app}, last: {sp, app} } — run time only.
const snapPanel = () => { const prev = live.appearanceOverride; live.appearanceOverride = null; const r = { sp: clone(seedForSnapshot()), app: { ...getElementAppearance() } }; live.appearanceOverride = prev; return r; };
const diffKeys = (a, b) => { const d = {}; Object.keys(b).forEach(k => { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) d[k] = b[k]; }); return d; };
function seedSelection() {
  const ix = [...state.symbolSelection].sort((a, b) => a - b);
  return ix.length && ix.every(i => { const c = state.symbolCells[i]; return c && c.source === 'seed' && !c.locked; }) ? ix : null;
}
// Selected cells that all draw the same Component (none locked): its panel opens on the first, as a double-click does,
// with no dim and no Done (rt.symbolEdit.soft); it ends — keeping a changed Component as ‹name› ′ — when the selection
// changes, on Esc, or on another step.
function componentSelection() {
  const ix = [...state.symbolSelection].sort((a, b) => a - b), cs = ix.map(i => state.symbolCells[i]), E = rt.symbolEdit;
  const nm = c => (E && E.kind === 'component' && c.componentName === E.tmp ? E.name : c.componentName);   // a cell on the working copy is still that Component
  if (!ix.length || !cs.every(c => c && c.source === 'component' && !c.locked && nm(c) === nm(cs[0]) && LIBRARY.peek()[c.componentName])) return null;
  return { i: ix[0], name: nm(cs[0]) };
}
export function syncSelBind() {
  if (state.activeTier !== 'symbol') return;
  // Both panels open only after a double press on one of the selected cells (Diego, Dec 1, 2026: "la colonna element si
  // attiva solo al doppio click sulla cella o celle" — "Sì, anche Component"): symbolDoublePress arms rt.symbolBindArm
  // with the selection ('c:' + cells for a Component); a plain selection keeps the Symbol's own panel; a new one disarms it.
  const sel = [...state.symbolSelection].sort((a, b) => a - b).join(',');
  const E = rt.symbolEdit, comp = componentSelection(), compArmed = !!comp && rt.symbolBindArm === 'c:' + sel;
  if (E) {
    if (!E.soft || (compArmed && comp.i === E.index && comp.name === E.name)) return;
    exitSymbolEdit({ quiet: true });
  }
  if (compArmed) { unbindSelection(); enterSymbolEdit(comp.i, { soft: true }); return; }
  const ix = seedSelection(), key = ix ? ix.join(',') : '', B = rt.symbolBind;
  if (B && B.key === key) return;
  if (!ix || rt.symbolBindArm !== key) { rt.symbolBindArm = null; unbindSelection(); return; }
  const before = B ? B.before : { seed: clone(seedForSnapshot()), app: clone(getElementAppearance()) };
  const c = state.symbolCells[ix[0]];
  live.appearanceOverride = null;
  applyElementSnapshot(c.seedParams ? clone(c.seedParams) : { ...before.seed, type: c.seedType }, { ...before.app, ...(c.ownAppearance || {}), ...(c.appearancePatch || {}) });
  live.appearanceOverride = before.app;   // the other cells keep the Element's look
  rt.symbolBind = { key, cells: ix, before, last: snapPanel(), tSp: {}, tApp: {}, fullSp: null, kind: 'element' };
  scopeSession(rt.symbolBind, rt.symbolBindPress != null && ix.includes(rt.symbolBindPress) ? rt.symbolBindPress : ix[0], ix, elementUses(ix));
  rt.symbolBind.cells = [...scopeTargets(rt.symbolBind)].sort((a, b) => a - b);
  syncScopeUI();
  showShaping();
  const names = new Set(ix.map(i => { const x = state.symbolCells[i]; return x.elementName || SEED_NAME(x.seedType); }));   // no mode to finish here: no "editing" (DS REVIEW)
  ctrl('symbol-edit-state').textContent = names.size === 1 ? `${[...names][0]}${ix.length > 1 ? ` · ${ix.length} cells` : ''}` : `${ix.length} cells selected`;
  ctrl('symbol-edit-state-section').hidden = false;
  syncCellShade(ix);
  if (!B) ctrl('panel').scrollTop = 0;   // the panel's first sections are the cell's now
}
export function unbindSelection() {
  const B = rt.symbolBind;
  if (!B) return;
  rt.symbolBind = null;
  live.appearanceOverride = null;
  applySeedToPanel(B.before.seed);   // the Element step's Element, as it was
  applyAppearanceToUI(B.before.app);
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  ctrl('symbol-edit-state-section').hidden = true; ctrl('symbol-edit-state').textContent = '';
  ctrl('cell-shade').hidden = true; ctrl('row-edit-scope').hidden = true;
}
function bindEdit() {
  const B = rt.symbolBind, now = snapPanel(), dSp = diffKeys(B.last.sp, now.sp), dApp = diffKeys(B.last.app, now.app);
  B.last = now;
  if (!Object.keys(dSp).length && !Object.keys(dApp).length) return;
  if ('type' in dSp) { B.fullSp = clone(now.sp); B.tSp = {}; } else Object.assign(B.tSp, clone(dSp));
  Object.assign(B.tApp, dApp);
  B.cells.forEach(i => applyBound(B, i));
  renderSymbolCanvasOnly();
}
// what was touched so far, on one cell — from the cell as it was (so a cell that joins the targets later takes it all)
function applyBound(B, i) {
  const o = B.orig.get(i), c = state.symbolCells[i];
  if (!c || c.locked || !o) return;
  if (!B.fullSp && !Object.keys(B.tSp).length && !Object.keys(B.tApp).length) return;
  const whole = B.fullSp || (o.seedType !== B.last.sp.type ? B.last.sp : null);   // another shape than the panel's: it takes the panel's whole shape (as before)
  const sp = whole ? { ...clone(whole), ...clone(B.tSp) } : { ...(o.seedParams || {}), ...clone(B.tSp) };
  patchCell(c, { seedType: whole ? whole.type : o.seedType, seedParams: sp, ownAppearance: { ...(o.ownAppearance || B.before.app), ...B.tApp } });
}

// A cell's own Gradient + Shadow: the shading of its own first ink (cell.ownShades), while it draws with its own inks
// (Colour by › Element's colours / Palette in order); a cell on the Symbol's Palette takes the Palette's shading.
let cellShadeEd = null;
const shadeTargets = () => (rt.symbolEdit ? [rt.symbolEdit.index] : rt.symbolBind ? rt.symbolBind.cells : []);
function shadeCtx() {
  const c = state.symbolCells[shadeTargets()[0]], own = (c && cellOwnInks(c)) || state.colors, C = Organica.color;
  return { tints: C ? [].concat(...own.map(h => C.scale(h).map(st => st.hex))) : [], paper: (c && c.ownPaper) || (state.paperColor && state.paperColor !== 'none' ? state.paperColor : '#ffffff') };
}
function syncCellShade(ix) {
  const wrap = ctrl('cell-shade'), note = ctrl('cell-shade-note'), host = ctrl('cell-shade-host');
  const c = state.symbolCells[ix[0]], own = c && c.source === 'seed' ? cellOwnInks(c) : null;
  wrap.hidden = false;
  if (!own || !Organica.shadeEditor) {
    note.hidden = false; host.hidden = true;
    note.textContent = ix.length > 1 ? 'These cells take their colour from the Symbol’s Palette: their Gradient and Shadow are the Palette’s' : 'This cell takes its colour from the Symbol’s Palette: its Gradient and Shadow are the Palette’s';
    return;
  }
  note.hidden = true; host.hidden = false;
  const hex = own[0], v = { hex, def: (c.ownShades || {})[hex] || null, label: 'Cell’s colour 1' };   // the cell's own first ink (DS REVIEW: 'Cell colour' is the ink picker's name)
  if (cellShadeEd && host.firstChild) { cellShadeEd.set(v); return; }
  cellShadeEd = Organica.shadeEditor.mount(host, { ...v, ctx: shadeCtx, cast: { edge: () => true },
    onChange: def => {
      const S = Organica.shading, first = cellOwnInks(state.symbolCells[shadeTargets()[0]]);
      shadeTargets().forEach(i => {
        const x = state.symbolCells[i], ink = x && cellOwnInks(x);
        if (!ink || x.locked) return;
        const h = ink[0], m = { ...(x.ownShades || {}) };
        const d = !def ? null : (first && h === first[0]) || !S ? def : S.withColour(Object.assign(clone(def), { inkMid: null, inkCore: null }), h, shadeCtx());
        if (d) m[h] = d; else delete m[h];
        x.ownShades = Object.keys(m).length ? m : null;
      });
      renderSymbolCanvasOnly();
    } });
}
// A double press on a Symbol cell (11-symbol-ui.js): with several Element cells selected and this one among them, the
// Element panel opens on all of them (no dim, no Done); otherwise the one cell is edited in context (enterSymbolEdit).
export function symbolDoublePress(i) {
  const sel = state.symbolSelection, comp = componentSelection();
  if (comp && sel.size > 1 && sel.has(i)) {   // several cells of one Component: its panel on them (no dim, no Done)
    rt.symbolBindArm = 'c:' + [...sel].sort((a, b) => a - b).join(',');
    syncSelBind(); renderCellPropertiesPanel();
    return true;
  }
  const ix = seedSelection();
  if (ix && ix.length > 1 && ix.includes(i)) {
    if (rt.symbolEdit) exitSymbolEdit({ quiet: true });
    rt.symbolBindArm = ix.join(','); rt.symbolBindPress = i;
    syncSelBind(); renderCellPropertiesPanel();
    return true;
  }
  return enterSymbolEdit(i);
}
provide({ syncSelBind: () => syncSelBind, unbindSelection: () => unbindSelection, symbolDoublePress: () => symbolDoublePress });

