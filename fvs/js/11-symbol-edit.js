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
import { PALETTE_MAX, cellInk, cellInks, cellOwnInks, live, state, symbolSlotOn } from './engine/00-core.js';
import { SEED_ICONS, seedForSnapshot } from './engine/02-seed-ui.js';
import { ELEMENT_LIB, buildComponentItems, getElementAppearance } from './engine/04-appearance.js';
import { LIBRARY, setEditComponent } from './engine/07-library.js';
import { getSymbolGrid, symbolFrame } from './engine/08-symbol-grid.js';
import { buildSymbolItems, slotShades, symbolSpanLayout } from './engine/09-symbol-render.js';
import { patchCell } from './engine/11-symbol-ui.js';
import { componentUsage, elementInLivePaper } from './engine/15-export-library-view.js';
import { buildPalette, ctrl, syncShadeEditor } from './00-core.js';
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
    patchCell(c, { source: 'seed', seedType: src.seedType, seedParams: clone(src.seedParams), ownAppearance: { ...(src.ownAppearance || {}) }, appearancePatch: null, ...(src.ownShades ? { ownShades: clone(src.ownShades) } : {}),
      ...(E.coloured ? { ownColors: (src.ownColors || []).slice(), ownShades: src.ownShades ? clone(src.ownShades) : null, ownPaper: src.ownPaper || null, color: null, colorsSet: src.colorsSet || undefined } : {}) }); });
}
// A Component: the targets draw the working copy under E.tmp — its own entry when every cell that uses it is a target and
// nothing outside this Symbol uses it, else the new name reserved on entry (‹name› ′) —, the others keep the saved one
function retargetComponent(E) {
  const T = scopeTargets(E);
  E.tmp = E.ownOk && E.uses.every(i => T.has(i)) ? E.name : E.newName;
  setEditComponent(E.tmp, E.work);
  E.uses.forEach(i => { const c = state.symbolCells[i]; if (c && c.source === 'component') {
    c.componentName = T.has(i) ? E.tmp : E.name;
    // its colours set here (the strip): the targets draw them whatever the Symbol's Palette says; the others as they were
    const was = E.origSet.get(i);
    if (T.has(i) && E.coloured) { c.colorsSet = true; delete c.colourway; } else { if (was && was.set) c.colorsSet = true; else delete c.colorsSet; if (was && was.cw) c.colourway = clone(was.cw); }
  } });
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
    E.origSet = new Map(uses.map(k => [k, { set: !!state.symbolCells[k].colorsSet, cw: state.symbolCells[k].colourway ? clone(state.symbolCells[k].colourway) : null }]));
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
  if (comp) showSceProps(); else showShaping();
  syncCellPalette();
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
// the Layers' buttons (add, delete, duplicate, hide, role, colour, group) change the Element with a click: once their own
// handler has run, the cell takes it as for any other edit
export const layerClick = e => !!e.target.closest('#btn-layer-add, #layer-ink-pop button, [data-layer-act]:not([data-layer-act="select"])');
ctrl('panel').addEventListener('click', e => { if (layerClick(e)) setTimeout(() => liveBind({ target: ctrl('layers-section') }), 0); });

// The Element as edited, into the Element library: the entry this cell's last edit made (when no Paper uses it), else a
// new one — the Element it came from + ′ (saveElementVariant adds ′ to a taken name), or "‹shape› ‹time›".
function keepInLibrary(cell, mayOverwrite = true) {
  const all = ELEMENT_LIB.read(), own = mayOverwrite && cell.elementName && cell.elementMadeHere && all[cell.elementName] && !elementInLivePaper(cell.elementName) ? cell.elementName : null;
  if (own) { delete all[own]; ELEMENT_LIB.write(all); }
  const prev = { colors: state.colors, shades: state.inkShades, paper: state.paperColor };
  if (cell.ownColors && cell.ownColors.length) {   // the entry keeps the cell's own inks, with their Gradient + Shadow and Paper
    state.colors = cell.ownColors.slice();
    if (cell.colorsSet) { state.inkShades = cell.ownShades ? clone(cell.ownShades) : {}; if (cell.ownPaper) state.paperColor = cell.ownPaper; }
  }
  let name = null;
  try { name = saveElementVariant(0, false, false, '0°', own || cell.elementName || undefined); } finally { state.colors = prev.colors; state.inkShades = prev.shades; state.paperColor = prev.paper; }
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
  ctrl('sce-cell-section').hidden = true; endCellPalette();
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
// ⌘Z while a colours session lasts (Diego, Dec 2, 2026): the last colour change first — before the in-context guard below
document.addEventListener('keydown', e => {
  if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || state.activeTier !== 'symbol' || !cellColourCanUndo()) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;   // keep native text undo
  e.preventDefault(); e.stopImmediatePropagation(); cellColourUndo();
}, true);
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
  if (rt.symbolRecolour) { if (rt.symbolRecolour.key === sel && rt.symbolBindArm === 'm:' + sel) return; endRecolour(); renderSymbolCanvasOnly(); }
  if (rt.symbolBindArm === 'm:' + sel && !rt.symbolEdit) { unbindSelection(); startRecolour(sel.split(',').map(Number)); return; }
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
  rt.symbolBind = { key, cells: ix, before, last: snapPanel(), tSp: {}, tApp: {}, fullSp: null, kind: 'element', start: drawnInks(ix[0]).map(h => String(h).toLowerCase()), startShades: drawnShades(ix[0]), colours: null };
  scopeSession(rt.symbolBind, rt.symbolBindPress != null && ix.includes(rt.symbolBindPress) ? rt.symbolBindPress : ix[0], ix, elementUses(ix));
  rt.symbolBind.cells = [...scopeTargets(rt.symbolBind)].sort((a, b) => a - b);
  syncScopeUI();
  showShaping();
  const names = new Set(ix.map(i => { const x = state.symbolCells[i]; return x.elementName || SEED_NAME(x.seedType); }));   // no mode to finish here: no "editing" (DS REVIEW)
  ctrl('symbol-edit-state').textContent = names.size === 1 ? `${[...names][0]}${ix.length > 1 ? ` · ${ix.length} cells` : ''}` : `${ix.length} cells selected`;
  ctrl('symbol-edit-state-section').hidden = false;
  syncCellPalette();
  if (!B) ctrl('panel').scrollTop = 0;   // the panel's first sections are the cell's now
}
export function unbindSelection() {
  endRecolour();
  const B = rt.symbolBind;
  if (!B) return;
  rt.symbolBind = null;
  live.appearanceOverride = null;
  applySeedToPanel(B.before.seed);   // the Element step's Element, as it was
  applyAppearanceToUI(B.before.app);
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  ctrl('symbol-edit-state-section').hidden = true; ctrl('symbol-edit-state').textContent = '';
  endCellPalette(); ctrl('row-edit-scope').hidden = true;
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
  if (B.colours) recolourSeed(c, o, B.colours.colors, B.colours.shades, i);
  else if (B.reset) { settleCell(c, o); delete c.colorsSet; }   // the reset drops the flag, also one set before this session (as one cell's)
  else if (B.own) { settleCell(c, o); keepOwn(c, o); }   // Use their own colours (Dec 2, 2026)
  if (!B.fullSp && !Object.keys(B.tSp).length && !Object.keys(B.tApp).length) return;
  const whole = B.fullSp || (o.seedType !== B.last.sp.type ? B.last.sp : null);   // another shape than the panel's: it takes the panel's whole shape (as before)
  const sp = whole ? { ...clone(whole), ...clone(B.tSp) } : { ...(o.seedParams || {}), ...clone(B.tSp) };
  patchCell(c, { seedType: whole ? whole.type : o.seedType, seedParams: sp, ownAppearance: { ...(o.ownAppearance || B.before.app), ...B.tApp } });
}

// ── The colours of what a cell holds (Diego, Dec 2, 2026 — O-117: "change the color, shadow, gradient of one element or
// component that is within the symbol"): a second Palette strip (Organica.paletteKit, its own hosts) on the session's
// content — its number of colours fixed, each with its Gradient + Shadow. They go where its shape goes: an Element edited in
// context → its cell (+ Apply to) and the library on Done (‹name› ′); Element cells selected → their own copies; a Component
// → its working copy, kept as ‹name› ′. A selection of different contents (rt.symbolRecolour) takes the strip by slot.
// A cell whose colours were set here carries cell.colorsSet: it draws them whatever Colour by and Keep own colours say.
let cellKit = null;
const recolourKey = () => [...state.symbolSelection].sort((a, b) => a - b).join(',');
// what a cell draws now, as a list of inks (its Element's own, a Component's — recoloured or by slot —, else the cell's ink)
function drawnInks(i) {
  const c = state.symbolCells[i];
  if (!c) return [];
  if (c.source === 'component') {
    const e = LIBRARY.peek()[c.componentName], it = buildSymbolItems().find(x => x.index === i);
    return (it && it.nestedColors) || (c.colourway && c.colourway.colors) || (e && e.colors) || [];
  }
  return cellInks(c) || [cellInk(c, i)];
}
// colorsSet only for a real change (Diego, Dec 2, 2026: a cell kept the flag with the colours it already drew, then stood
// out once Keep own colours went off): colours + shading equal to what the cell drew as it was (o) → the cell goes back
// to o, flag included
function sameAsDrawn(i, o, cols, shades) {
  const cur = state.symbolCells[i];
  let d, os;
  state.symbolCells[i] = o;
  try { d = drawnInks(i); os = drawnShades(i); } finally { state.symbolCells[i] = cur; }
  const L = a => (a || []).map(h => String(h).toLowerCase()).join(',');
  if (L(cols) !== L(d)) return false;
  const J = v => JSON.stringify(v || null);
  return cols.every(h => J(shades && shades[h]) === J(os[h]));
}
const settleCell = (c, o) => Object.assign(c, { ownColors: o.ownColors || null, ownShades: o.ownShades || null, ownPaper: o.ownPaper || null, color: o.color || null, colorsSet: o.colorsSet || undefined });
// …and the Gradient + Shadow it draws them with (Diego, Dec 2, 2026: the panel said Shadow None on a cell drawing the
// Symbol's Speckle): by slot the Symbol's shading of each ink (its own following where the Symbol's ink has none), else
// the cell's own
function drawnShades(i) {
  const c = state.symbolCells[i];
  if (!c || c.source === 'component') return {};
  if (!c.colorsSet && symbolSlotOn() && c.ownColors && c.ownColors.length) return clone(slotShades(c.ownColors, c.ownShades, drawnInks(i)) || {});
  if (c.ownShades) return clone(c.ownShades);
  const m = {}; drawnInks(i).forEach(h => { const d = state.inkShades && state.inkShades[String(h).toLowerCase()]; if (d) m[String(h).toLowerCase()] = clone(d); });
  return m;
}
// one Element cell, from the cell as it was (o), takes the strip by slot (S[k % n]) with the strip's shading
function recolourSeed(c, o, S, shades, i) {
  const n = Math.max(1, (o.ownColors && o.ownColors.length) || 1), cols = Array.from({ length: n }, (_, k) => S[k % S.length]);
  const m = {}; cols.forEach(h => { if (shades && shades[h]) m[h] = clone(shades[h]); });
  if (i != null && !o.colorsSet && sameAsDrawn(i, o, cols, m)) { settleCell(c, o); return; }
  Object.assign(c, { ownColors: cols, ownShades: Object.keys(m).length ? m : null, ownPaper: o.ownPaper || null, color: null, colorsSet: true });
}
// the session's colours: get → { colors, shades }, set ← { colors?, shades? }
function cellPalTarget() {
  const E = rt.symbolEdit, B = rt.symbolBind, R = rt.symbolRecolour;
  if (E && E.kind === 'component') return {
    get: () => ({ colors: E.work.colors || [], shades: E.work.inkShades || {} }),
    set: p => { if (p.colors) E.work.colors = p.colors.slice(); if (p.shades) E.work.inkShades = p.shades;
      E.dirty = true; E.coloured = true; retargetComponent(E); },
  };
  if (E) {
    const c = () => state.symbolCells[E.index];
    return {
      get: () => ({ colors: (c().colorsSet && c().ownColors) || drawnInks(E.index), shades: c().colorsSet ? c().ownShades || {} : drawnShades(E.index) }),
      set: p => { const x = c(), cols = p.colors || (x.colorsSet && x.ownColors) || drawnInks(E.index);
        const m = {}, sh = p.shades || (x.colorsSet ? x.ownShades : drawnShades(E.index)) || {}; cols.forEach(h => { if (sh[h]) m[h] = sh[h]; });
        if (E.wasEmpty && !E.dirty && x.source !== 'seed') return;   // an empty cell takes its colours once it holds a shape
        const o = E.orig.get(E.index);
        if (o && !o.colorsSet && sameAsDrawn(E.index, o, cols, m)) {
          settleCell(x, o); E.coloured = false;
          scopeTargets(E).forEach(i => { const c = state.symbolCells[i], v = E.orig.get(i); if (i !== E.index && c && v && !c.locked) settleCell(c, v); });
          spreadElement(E); return; }
        Object.assign(x, { ownColors: cols.slice(), ownShades: Object.keys(m).length ? m : null, color: null, colorsSet: true });
        E.dirty = true; E.coloured = true; spreadElement(E); },
    };
  }
  const S = B || R;
  if (!S) return null;
  return {
    get: () => S.colours || { colors: S.start, shades: S.startShades || {} },
    set: p => { S.colours = { colors: (p.colors || (S.colours || {}).colors || S.start).slice(), shades: p.shades || (S.colours || {}).shades || S.startShades || {} };
      if (B) B.cells.forEach(i => applyBound(B, i)); else applyRecolour(R); },
  };
}
// ── Undo of the colours in context (Diego, Dec 2, 2026). While a session lasts (an Element or a Component in context, Element
// cells bound, a mixed selection) every colour change — the strip, its Gradient / Shadow, the two resets — is a step: ⌘Z
// (or the Symbol's Undo) takes the colours back as they were before it, the shape edits made since stay. A burst (a
// picker dragged) is one step. When the session ends its result is one step of the Symbol's own Undo, as before.
const COLOUR_FIELDS = ['ownColors', 'ownShades', 'ownPaper', 'color', 'colorsSet', 'colourway'];
const copy = v => (v === undefined ? undefined : clone(v));
const colourSession = () => rt.symbolEdit || rt.symbolBind || rt.symbolRecolour;
let colourUndo = { session: null, steps: [] }, colourBurst = 0;
function colourSnap() {
  const E = rt.symbolEdit, S = rt.symbolBind || rt.symbolRecolour;
  return {
    cells: state.symbolCells.map(c => c && Object.fromEntries(COLOUR_FIELDS.map(k => [k, copy(c[k])]))),
    work: E && E.kind === 'component' ? { colors: copy(E.work.colors), inkShades: copy(E.work.inkShades), paperColor: E.work.paperColor, set: [...E.origSet].map(([i, v]) => [i, v.set]) } : null,
    coloured: E ? E.coloured : undefined,
    S: S ? { colours: copy(S.colours), reset: S.reset, own: S.own } : null,
  };
}
// before a colour change: one step per burst (changes closer than half a second are one)
function pushColourStep() {
  const X = colourSession();
  if (!X) return;
  if (colourUndo.session !== X) colourUndo = { session: X, steps: [] };
  if (!colourBurst) { colourUndo.steps.push(colourSnap()); if (colourUndo.steps.length > 40) colourUndo.steps.shift(); }
  clearTimeout(colourBurst); colourBurst = setTimeout(() => { colourBurst = 0; }, 500);
  if (hooks.syncSymbolUndo) hooks.syncSymbolUndo();
}
export const cellColourCanUndo = () => !!colourSession() && colourUndo.session === colourSession() && colourUndo.steps.length > 0;
export function cellColourUndo() {
  if (!cellColourCanUndo()) return false;
  const u = colourUndo.steps.pop(), E = rt.symbolEdit, S = rt.symbolBind || rt.symbolRecolour;
  clearTimeout(colourBurst); colourBurst = 0;
  if (E && E.kind === 'component' && u.work) {
    E.work.colors = u.work.colors; E.work.inkShades = u.work.inkShades; E.work.paperColor = u.work.paperColor;
    u.work.set.forEach(([i, v]) => { const o = E.origSet.get(i); if (o) o.set = v; });
  }
  if (E) E.coloured = u.coloured;
  if (S && u.S) Object.assign(S, u.S);
  if (E && E.kind === 'component') retargetComponent(E);
  u.cells.forEach((v, i) => { const c = state.symbolCells[i]; if (!c || !v) return;
    COLOUR_FIELDS.forEach(k => { if (v[k] === undefined) delete c[k]; else c[k] = v[k]; }); });
  syncCellPalette(); renderSymbolCanvasOnly();
  if (hooks.syncSymbolUndo) hooks.syncSymbolUndo();
  return true;
}
export function syncCellPalette() {
  // the Palette section, where the Element step has it (Diego, Dec 2, 2026: the column identical to the Element's): its
  // strip and Gradient + Shadow take what the cell holds while a session lasts; endCellPalette gives them back
  const T = cellPalTarget();
  if (!T || !Organica.paletteKit || state.activeTier !== 'symbol') { endCellPalette(); return; }
  const n = Math.max(1, T.get().colors.length);
  ctrl('panel').classList.add('is-cell-colours');
  cellKit = Organica.paletteKit.strip(ctrl('fvs-palette'), ctrl('fvs-shade'), {
    tool: 'Organic Visual System', min: n, max: n, pickInto: 'active',
    get: () => { const t = cellPalTarget(); return t ? t.get() : { colors: [], shades: {} }; },
    paper: () => (state.paperColor && state.paperColor !== 'none' ? state.paperColor : '#ffffff'),
    sheet: () => ({ x: 0, y: 0, w: 100, h: 100 }),
    cast: { edge: () => true },
    set: p => { const t = cellPalTarget(); if (!t) return; pushColourStep(); t.set({ ...(p.colors ? { colors: p.colors.map(h => String(h).toLowerCase()) } : {}), ...(p.shades ? { shades: p.shades } : {}) }); ctrl('btn-cell-palette-reset').disabled = !cellColoursSet(); renderSymbolCanvasOnly(); },
  });
  cellKit.rebuild();
  // the title's hint: what is coloured; the reset says where the colours go back to (DS CONSULT: it follows Keep own colours)
  const E = rt.symbolEdit, X = rt.symbolBind || rt.symbolRecolour, nCells = X ? X.cells.length : 1, c0 = E ? state.symbolCells[E.index] : null;
  ctrl('cell-palette-hint').textContent = E ? (E.kind === 'component' ? E.name : (c0 && (c0.elementName || (c0.source === 'seed' ? SEED_NAME(c0.seedType) : ''))) || '') : `${nCells} cells`;
  const R = rt.symbolRecolour, locked = R ? R.cells.filter(i => state.symbolCells[i] && state.symbolCells[i].locked).length : 0, note = ctrl('cell-palette-note');
  note.hidden = !R;
  if (R) note.textContent = 'Each cell takes colour 1, colour 2… in place of its own.' + (locked ? ` ${locked === 1 ? 'The locked cell keeps its colours.' : `${locked} locked cells keep their colours.`}` : '');
  const btn = ctrl('btn-cell-palette-reset'), slot = state.colorRule && state.colorRule.contents === 'slot';
  btn.textContent = slot ? 'Use the Symbol’s colours' : nCells > 1 ? 'Use their own colours' : 'Use its own colours';
  btn.disabled = !cellColoursSet();
  // with Keep own colours off, the other way too: the content's own colours, kept whatever the Symbol's Palette says
  const own = ctrl('btn-cell-palette-own');
  own.hidden = !slot; own.textContent = nCells > 1 ? 'Use their own colours' : 'Use its own colours';
}
// the session is over: the Palette section is the Symbol's again
export function endCellPalette() {
  if (!ctrl('panel').classList.contains('is-cell-colours')) return;
  ctrl('panel').classList.remove('is-cell-colours');
  ctrl('cell-palette-note').hidden = true; ctrl('cell-palette-hint').textContent = '';
  cellKit = null;
  buildPalette(); syncShadeEditor();
  colourUndo = { session: null, steps: [] };   // the session's result is one step of the Symbol's Undo now
  if (hooks.syncSymbolUndo) hooks.syncSymbolUndo();
}
// a layer added in context takes a new colour in what the cell holds, not in the Symbol's Palette (07-library addLayer)
provide({ layerInkInContext: () => (slot, hex) => {
  const E = rt.symbolEdit, B = rt.symbolBind, T = cellPalTarget();
  if (!T || !(E || B)) return false;
  const cols = T.get().colors.slice();
  if (cols.length <= slot && cols.length < PALETTE_MAX) { cols.push(hex); T.set({ colors: cols }); syncCellPalette(); }
  return true;
} });
// colours set here on any of the session's cells (the reset shows then)
function cellColoursSet() {
  const E = rt.symbolEdit, X = scopeSession$() || rt.symbolRecolour;
  if (E && E.coloured) return true;
  const ix = E ? [...scopeTargets(E)] : X ? (X.cells || []) : [];
  return ix.some(i => state.symbolCells[i] && state.symbolCells[i].colorsSet);
}
// An Element cell's own colours: its library Element's (as it was dropped in), else what it holds; null = none (a plain seed)
function ownOf(c) {
  const e = c && c.elementName && ELEMENT_LIB.read()[c.elementName];
  if (e && e.colors && e.colors.length) return { ownColors: e.colors.slice(), ownShades: e.inkShades ? clone(e.inkShades) : null, ownPaper: e.paperColor || null };
  return c && c.ownColors && c.ownColors.length ? { ownColors: c.ownColors.slice(), ownShades: c.ownShades ? clone(c.ownShades) : null, ownPaper: c.ownPaper || null } : null;
}
const keepOwn = (c, o) => { const own = ownOf(o || c); if (own) Object.assign(c, own, { color: null, colorsSet: true }); };
// Use its own colours (Diego, Dec 2, 2026 — a new content takes the Symbol's colours, this keeps its own): the cells keep
// their Element's or Component's colours and shading, marked colorsSet so the Symbol's Palette leaves them
ctrl('btn-cell-palette-own').addEventListener('click', () => {
  pushColourStep();
  const E = rt.symbolEdit, B = rt.symbolBind, R = rt.symbolRecolour;
  if (E && E.kind === 'component') {
    const e = LIBRARY.peek()[E.name];
    if (e) { E.work.colors = (e.colors || []).slice(); E.work.inkShades = e.inkShades ? clone(e.inkShades) : undefined; E.work.paperColor = e.paperColor; }
    E.coloured = false; const T = scopeTargets(E); E.origSet.forEach((v, i) => { v.set = T.has(i); });
    retargetComponent(E);
  } else if (E) {
    E.coloured = false;
    [E.index, ...scopeTargets(E)].forEach(i => { const c = state.symbolCells[i]; if (c && !c.locked) keepOwn(c, E.orig.get(i)); });
  } else if (B || R) {
    const S = B || R; S.colours = null; S.reset = false; S.own = true;
    if (B) B.cells.forEach(i => applyBound(B, i)); else applyRecolour(R);
  }
  syncCellPalette(); renderSymbolCanvasOnly();
});
// Back to the colours the content came with: the cells' colours set here go, the Component's working copy takes its
// library colours again
ctrl('btn-cell-palette-reset').addEventListener('click', () => {
  pushColourStep();
  const E = rt.symbolEdit, B = rt.symbolBind, R = rt.symbolRecolour;
  if (E && E.kind === 'component') {
    const e = LIBRARY.peek()[E.name];
    if (e) { E.work.colors = (e.colors || []).slice(); E.work.inkShades = e.inkShades ? clone(e.inkShades) : undefined; E.work.paperColor = e.paperColor; }
    E.coloured = false; E.origSet.forEach(v => { v.set = false; });
    retargetComponent(E);
  } else if (E) {
    const o = E.orig.get(E.index), x = state.symbolCells[E.index];
    // colours set before this session stay the content's own (they are its Element's now); only the flag goes
    const back = (c, v) => { if (v && !v.colorsSet) Object.assign(c, { ownColors: v.ownColors || null, ownShades: v.ownShades || null, ownPaper: v.ownPaper || null, color: v.color || null }); delete c.colorsSet; };
    back(x, o); E.coloured = false;
    E.orig.forEach((v, i) => { if (i !== E.index && scopeTargets(E).has(i)) back(state.symbolCells[i], v); });
  } else if (B || R) {
    const S = B || R; S.colours = null; S.reset = true; S.own = false;
    if (B) B.cells.forEach(i => applyBound(B, i)); else applyRecolour(R);
  }
  syncCellPalette(); renderSymbolCanvasOnly();
});

// ── A selection of different contents (Elements and Components mixed): one strip, every selected cell by slot. Element
// cells change their own copies; each Component a working copy per name, kept as ‹name› ′ when the session ends (the
// selection changes, Esc, another step) — the selected cells use it, the others keep the original.
// rt.symbolRecolour = { key, cells, orig: Map(i → cell), start (the strip's first colours), colours, comps: Map(name → work) }
function startRecolour(ix) {
  const start = [];
  ix.forEach(i => drawnInks(i).forEach((h, k) => { if (start[k] == null) start[k] = String(h).toLowerCase(); }));
  rt.symbolRecolour = { key: ix.join(','), cells: ix, orig: new Map(ix.map(i => [i, clone(state.symbolCells[i])])), start: start.length ? start : state.colors.slice(0, 1), startShades: drawnShades(ix[0]), colours: null, comps: new Map() };
  const n = ix.length;
  ctrl('symbol-edit-state').textContent = `${n} cells · colours`;
  ctrl('symbol-edit-state-section').hidden = false;
  syncCellPalette();
  ctrl('panel').scrollTop = 0;
}
function applyRecolour(R) {
  const P = R.colours;
  R.cells.forEach(i => {
    const o = R.orig.get(i), c = state.symbolCells[i];
    if (!c || !o || o.locked) return;
    if (!P) { const x = state.symbolCells[i] = clone(o); if (R.reset) delete x.colorsSet;
      if (R.own) { if (x.source === 'component') { delete x.colourway; x.colorsSet = true; } else if (x.source === 'seed') keepOwn(x, o); }
      return; }
    if (c.source === 'component') {
      const e = LIBRARY.peek()[o.componentName]; if (!e) return;
      const cols = (e.colors || [P.colors[0]]).map((_, k) => P.colors[k % P.colors.length]), m = {};
      cols.forEach(h => { if (P.shades && P.shades[h]) m[h] = clone(P.shades[h]); });
      c.colourway = { colors: cols, paper: e.paperColor, ...(Object.keys(m).length ? { shades: m } : {}) }; c.colorsSet = true;
      R.comps.set(o.componentName, true);
    } else if (c.source === 'seed') recolourSeed(c, o, P.colors, P.shades, i);
  });
}
// the session ends: each recoloured Component becomes ‹name› ′ (its colours by slot), the selected cells use it
function endRecolour() {
  const R = rt.symbolRecolour;
  if (!R) return;
  rt.symbolRecolour = null;
  if (R.colours) {
    const all = LIBRARY.read(), made = new Map();
    R.cells.forEach(i => {
      const c = state.symbolCells[i], o = R.orig.get(i);
      if (!c || c.source !== 'component' || !c.colourway || !o || o.locked) return;
      let nm = made.get(o.componentName + '|' + JSON.stringify(c.colourway));
      if (!nm) {
        nm = o.componentName + ' ′'; while (all[nm]) nm += '′';
        all[nm] = { ...clone(all[o.componentName]), colors: c.colourway.colors.slice(), inkShades: c.colourway.shades ? clone(c.colourway.shades) : undefined, savedAt: new Date().toISOString() };
        made.set(o.componentName + '|' + JSON.stringify(c.colourway), nm);
      }
      c.componentName = nm; c.componentMadeHere = true; delete c.colourway;
    });
    if (made.size && LIBRARY.write(all) !== false) {
      if (hooks.renderLibraryRail) hooks.renderLibraryRail();
      if (hooks.renderLibrary) hooks.renderLibrary();
      const names = [...new Set(made.values())];
      Organica.notice(`Saved to the Library as ${names.join(', ')}`, { kind: 'info' });
    }
  }
  endCellPalette();
  ctrl('symbol-edit-state-section').hidden = true; ctrl('symbol-edit-state').textContent = '';
}
provide({ syncCellPalette: () => syncCellPalette });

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
  // a selection of different contents (Diego, Dec 2, 2026): one strip, by slot, on every selected cell
  const all = [...sel].sort((a, b) => a - b), cs = all.map(k => state.symbolCells[k]);
  if (sel.size > 1 && sel.has(i) && cs.every(c => c && (c.source === 'seed' || c.source === 'component') && !c.locked)) {
    if (rt.symbolEdit) exitSymbolEdit({ quiet: true });
    rt.symbolBindArm = 'm:' + all.join(',');
    syncSelBind(); renderCellPropertiesPanel();
    return true;
  }
  return enterSymbolEdit(i);
}
provide({ syncSelBind: () => syncSelBind, unbindSelection: () => unbindSelection, symbolDoublePress: () => symbolDoublePress });

