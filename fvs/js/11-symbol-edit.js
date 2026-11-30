// Flexible Visual System · 11-symbol-edit — edit in context (Diego, Nov 30, 2026: "direttamente da Symbol … con un doppio
// click aprire quell'element … e modificarlo nel contesto"; plan docs/FVS-IN-CONTEXT.md). A double-click on a Symbol cell
// that holds an Element — or on an empty one — edits it right there: the other cells step back (--dim-opacity), the cell
// gets an ink outline, the panel shows the Element's Shape + Look & place (the same narrowed panel Component Edit's Edit
// shape… uses, .is-ce-shaping) and every edit redraws the cell. Done, Esc, a click on the sheet outside the cell or
// leaving the step ends it; an Element that changed is kept in the Element library (a new entry — Arc ′ — or the one this
// cell's last edit made, while nothing else uses it).
// The panel is the Element step's active Element: it is stashed on entry and put back on exit, and while the mode is on
// the other cells draw with the stashed look (live.appearanceOverride) — the edited cell carries its own (ownAppearance).
// The Element board never snaps the panel on the Symbol step (18-step-boards.js idle()). Component cells: next step.
// An ES module of fvs/js/main.js (app.js). Map docs/FVS.md §11.
import { rt } from './rt.js';
import { live, state } from './engine/00-core.js';
import { SEED_ICONS, seedForSnapshot } from './engine/02-seed-ui.js';
import { ELEMENT_LIB, getElementAppearance } from './engine/04-appearance.js';
import { getSymbolGrid, symbolFrame } from './engine/08-symbol-grid.js';
import { symbolSpanLayout } from './engine/09-symbol-render.js';
import { patchCell } from './engine/11-symbol-ui.js';
import { elementInLivePaper } from './engine/15-export-library-view.js';
import { ctrl } from './00-core.js';
import { applyAppearanceToUI, saveElementVariant } from './04-appearance.js';
import { applyElementSnapshot, applySeedToPanel } from './07-library.js';
import { renderCellPropertiesPanel, renderSymbol, renderSymbolCanvasOnly } from './11-symbol-ui.js';
import { hooks, provide } from './hooks.js';
provide({ symbolEditOutlineSVG: () => symbolEditOutlineSVG, symbolEditDecorate: () => symbolEditDecorate, exitSymbolEdit: () => exitSymbolEdit });

const clone = o => JSON.parse(JSON.stringify(o));
const SEED_NAME = t => (SEED_ICONS[t] || {}).name || t;
const editable = cell => !!cell && (cell.source === 'seed' || cell.source === 'empty');
const blocks = t => document.querySelectorAll(`.tier-block[data-tier="${t}"]`);

// rt.symbolEdit = { index, before: {seed, app}, wasEmpty, dirty } — run time only: a reload leaves the mode.
export const symbolEditing = () => !!rt.symbolEdit;

export function enterSymbolEdit(i) {
  if (rt.symbolEdit || state.activeTier !== 'symbol' || !getSymbolGrid()) return false;
  const cell = state.symbolCells[i];
  if (!editable(cell)) return false;
  if (cell.locked) { Organica.notice('This cell is locked — clear Lock cell in Cell properties to edit it', { kind: 'info' }); return false; }
  const before = { seed: clone(seedForSnapshot()), app: clone(getElementAppearance()) };
  rt.symbolEdit = { index: i, before, wasEmpty: cell.source === 'empty', dirty: false };
  // the cell's own Element into the panel; an empty cell starts from the Element being edited on the Element step
  if (cell.source === 'seed') applyElementSnapshot(cell.seedParams ? clone(cell.seedParams) : { ...before.seed, type: cell.seedType }, { ...before.app, ...(cell.ownAppearance || {}), ...(cell.appearancePatch || {}) });
  live.appearanceOverride = before.app;   // the other cells keep the Element's look while the panel is this cell's
  state.symbolSelection = new Set([i]);
  if (hooks.selectionTouched) hooks.selectionTouched(i);
  blocks('symbol').forEach(b => b.classList.remove('active'));
  blocks('element').forEach(b => b.classList.add('active', 'is-ce-shaping'));   // the cell's shape and look only (fvs.css)
  ctrl('fb-symbol-actions').hidden = true; ctrl('fb-symbol-edit-actions').hidden = false;
  // the state line (DS REVIEW, Nov 30, 2026): what is edited, and how to finish — announced
  const what = cell.source === 'seed' ? (cell.elementName || SEED_NAME(cell.seedType)) : 'New element';
  ctrl('symbol-edit-state').textContent = `${what} · editing — Esc or click outside to finish`;
  ctrl('symbol-edit-state-section').hidden = false;
  renderSymbolCanvasOnly();
  return true;
}

// Every edit in the Element panel goes to the edited cell (bubble phase: the control's own handler has run).
function liveBind(e) {
  const E = rt.symbolEdit;
  if (!E || !e.target.closest('.tier-block[data-tier="element"]')) return;
  const cell = state.symbolCells[E.index];
  if (!cell) return;
  const prev = live.appearanceOverride;
  live.appearanceOverride = null;   // the panel as it reads
  const sp = clone(seedForSnapshot()), app = { ...getElementAppearance() };
  live.appearanceOverride = prev;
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

export function exitSymbolEdit() {
  const E = rt.symbolEdit;
  if (!E) return;
  const cell = state.symbolCells[E.index];
  live.appearanceOverride = null;   // the panel reads as itself for the save
  const name = E.dirty && cell && cell.source === 'seed' ? keepInLibrary(cell) : null;
  applySeedToPanel(E.before.seed);   // the Element step's Element, as it was
  applyAppearanceToUI(E.before.app);
  rt.symbolEdit = null;
  blocks('element').forEach(b => b.classList.remove('active', 'is-ce-shaping'));
  if (state.activeTier === 'symbol') {
    blocks('symbol').forEach(b => b.classList.add('active'));
    ctrl('fb-symbol-actions').hidden = false;
  } else blocks(state.activeTier).forEach(b => b.classList.add('active'));
  ctrl('fb-symbol-edit-actions').hidden = true;
  ctrl('symbol-edit-state-section').hidden = true; ctrl('symbol-edit-state').textContent = '';
  if (state.activeTier === 'symbol') { renderSymbol(); renderCellPropertiesPanel(); }
  if (name) Organica.notice(`Saved to the Library as ${name}`, { kind: 'info' });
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
  return `<g class="sym-cell-edit-outline">${shape}</g>`;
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
provide({ enterSymbolEdit: () => enterSymbolEdit });
document.addEventListener('keydown', e => {
  if (!rt.symbolEdit) return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (e.key === 'Escape' && !(t && t.closest && t.closest('.org-modal'))) { e.preventDefault(); e.stopImmediatePropagation(); exitSymbolEdit(); return; }
  // the Symbol's Undo and Delete wait until the edit ends (the panel is the cell's while it lasts)
  if (!typing && ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' || e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
ctrl('btn-symbol-edit-done').addEventListener('click', exitSymbolEdit);
