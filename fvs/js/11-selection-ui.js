// Flexible Visual System · 11-selection-ui — the Symbol's selection is the interaction (Oct 28, 2026 — Diego, after Zones:
// "selection will be made only by the users with click or drag selection"). Cells picked on the canvas (click, drag,
// ⌘ / Shift) get a dot in the sheet's margin, wired to the last picked cell. The dot opens the Selection section of the
// right bar: Lock · Save selection · Clear; Content (the items A, B, C… dropped on the square drop target beside the
// dot, or picked with Choose content); Arrange (visual tiles: how the items share the selection); Transform; Rule (a
// Symbol rule or a generator — Symmetry, Continuity, Field); Cells. A saved selection stays live: its dot stays on the
// sheet (faded), its content and rule apply again whenever the Symbol is drawn anew (a resize keeps whole rows / columns).
// The evaluator is engine/11-zones applyZones (shared with the Figure's region rules); a saved selection is stored in
// state.symbolZones as { name, when, fill, rule, off } (entry.zones). An ES module of fvs/js/main.js. Map docs/FVS.md §6c, §11.
import { rt } from './rt.js';
import {
  live, pv, state
} from './engine/00-core.js';
import {
  ELEMENT_LIB, PATTERN_DEFAULTS, applyCellOrder, cellOrderState, planCellOrder, savedElementThumb
} from './engine/04-appearance.js';
import {
  savedElementEntrySVG
} from './engine/05-render-component.js';
import {
  LIBRARY
} from './engine/07-library.js';
import {
  getSymbolGrid, gridPart, snapPose, symbolFrame, withPlacementDefaults
} from './engine/08-symbol-grid.js';
import {
  currentSpanLayout, freeBox, tapeMode
} from './engine/09-symbol-render.js';
import {
  SYMBOL_ARRANGE, componentThumbSVG, symbolCellContext
} from './engine/10-suggest.js';
import {
  ASSET_LIBRARY, SYMBOL_LIBRARY, SYMBOL_RULES, addPhotoLayer, addTapeLayer, assetPastePlan, attachFree, buildAssetEntry, contentKey, detachCells, freeBounds, pruneEmptyFree, symbolLetterKeys, symbolPastePlan
} from './engine/11-symbol-ui.js';
import {
  SEL_ARRANGE, SEL_SEQS, SEL_WALKS, ZONE_FOLLOW, applyZones, arrangeLetters, contentOfCell, contentPatch, whenFromCells, zoneCells, zoneContexts,
  ARR_LABEL, WALK_LABEL,
} from './engine/11-zones.js';
import {
  ctrl
} from './00-core.js';
import {
  renderSuggestGallery
} from './10-suggest.js';
import {
  applyToSelection, elementPoses, elementPosePatch, openCellContentOverlay, renderCellPropertiesPanel, renderSymbol, renderSymbolCanvasOnly, syncSymbolRuleUI
} from './11-symbol-ui.js';
import { showTapeControls, syncInkOptions, syncPatternRows, usePhotoFile } from './04-appearance.js';
import { hooks, provide } from './hooks.js';
// Names earlier files reach at run time (hooks.*) — live getters.
provide({
  applySelectionsNow: () => applySelectionsNow, renderSelectionPanel: () => renderSelectionPanel, selectionOverlay: () => selectionOverlay,
  selectionLettersSVG: () => selectionLettersSVG, symbolLettersSVG: () => symbolLettersSVG, selectionDrop: () => selectionDrop, symbolPaste: () => symbolPaste, assetPaste: () => assetPaste,
  selectionRuleEdit: () => selectionRuleEdit, selectionTouched: () => selectionTouched, selectionFreeOpen: () => selectionFreeOpen, selectionTakeDos: () => selectionTakeDos,
  heldBySelections: () => heldBySelections, syncSelFree: () => syncSelFree, syncSelBar: () => syncSelBar, placeSelBar: () => placeSelBar, selectionItemCount: () => selectionItemCount, selectionHas: () => selectionHas
});

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const clone = o => JSON.parse(JSON.stringify(o));
const ctxsNow = () => { const g = getSymbolGrid(); return g ? zoneContexts(g) : []; };
const newSeed = () => 1 + Math.floor(Math.random() * 99999);
const LETTER = k => String.fromCharCode(65 + (k % 26));
// One letter per content on the whole Symbol (Show letters, Oct 28, 2026): the cells' letters, and an item of the
// Selection takes its content's letter — a new one past the Symbol's when it is in no cell yet. rt.letterKeys keeps the
// order shown, so a painted cell never re-letters the others.
function letterKeys() { rt.letterKeys = symbolLetterKeys(state.symbolCells, rt.letterKeys); return rt.letterKeys; }
const itemKey = it => { try { return contentKey(it.tpl ? contentOfCell(it.tpl) : contentPatch(it)); } catch (e) { return null; } };
function poolLetters(items) {
  const keys = letterKeys().slice();
  return items.map(it => { const k = itemKey(it); let i = k ? keys.indexOf(k) : -1; if (i < 0) { keys.push(k || ('?' + keys.length)); i = keys.length - 1; } return LETTER(i); });
}

// ── The model ────────────────────────────────────────────────
// A saved selection: { name, when, fill, rule, off }. fill = what goes in the cells ({arrange} · {content} · {empty}),
// rule = how they turn ({symbolRule} · {follow}). Save selection… always gives a name; the Zones of Oct 27 ({when, do},
// never pushed — or the nameless {name: '', fill, rule} the first build of this file made of them) are not selections
// anyone saved: they are dropped (what they did is already in the cells), so they draw no dot.
const isSaved = z => !!z && !!z.when && typeof z.name === 'string' && !!z.name.trim() && (z.fill !== undefined || z.rule !== undefined);
const savedList = () => { const z = state.symbolZones || []; if (!z.every(isSaved)) state.symbolZones = z.filter(isSaved); return state.symbolZones; };
const rulesOf = (when, z) => [z.fill && { when, do: z.fill, off: z.off }, z.rule && { when, do: z.rule, off: z.off }].filter(Boolean);
// The selection on show: a saved one (state.selPick) or the cells just picked (state.selDraft, kept until the selection
// changes — what it did stays in the cells).
function current() {
  if (state.selPick != null) { const z = savedList()[state.selPick]; if (z) return z; state.selPick = null; }
  if (!state.selDraft) state.selDraft = { fill: null, rule: null };
  return state.selDraft;
}
const draftWhen = () => ({ index: [...state.symbolSelection].sort((a, b) => a - b) });
const itemsOf = z => (z.fill && z.fill.arrange ? z.fill.arrange.pool : z.fill && z.fill.content ? [z.fill.content] : []) || [];
// how many items (A, B…) the selection on show holds: a rail drop adds the next one (O-157)
export const selectionItemCount = () => (state.symbolSelection.size ? itemsOf(current()).length : 0);
// the letter of an item the selection already holds for this Element / Component (any pose), else '' (O-163)
export function selectionHas(kind, name) {
  if (!state.symbolSelection.size) return '';
  const it = itemFor(kind, name), items = itemsOf(current()); if (!it) return '';
  const key = x => x.kind + '|' + String(x.name).replace(/^Element · /, '');
  const k = items.findIndex(x => key(x) === key(it));
  return k < 0 ? '' : poolLetters(items)[k];
}

// Every saved selection, then the open draft, written into the cells (the cells stay what is saved and drawn).
export function applySelectionsNow(opts = {}) {
  const grid = getSymbolGrid(); if (!grid) return;
  const rules = savedList().flatMap(z => rulesOf(z.when, z));
  if (state.selOpen && state.selPick == null && state.selDraft && state.symbolSelection.size) rules.push(...rulesOf(draftWhen(), state.selDraft));
  if (rules.length) state.symbolCells = applyZones(state.symbolCells, grid, rules).cells;
  if (opts.quiet) return;
  state.symbolSuggestions = []; renderSuggestGallery();
  renderSymbol();
}
// Cells a saved selection holds (Suggest leaves them as they are).
export function heldBySelections() {
  const ctxs = ctxsNow(), out = new Set();
  savedList().forEach(z => { if (!z.off && (z.fill || z.rule)) zoneCells(z.when, ctxs).forEach(i => out.add(i)); });
  return out;
}
// Every selected cell a free layer (a Tape, a photo or SVG, a detached Element / Component): its controls are all in the
// Selection, so it opens with the selection (Diego, Dec 6, 2026: a selected Tape showed nothing until its pill was found).
const allFreeSelected = () => state.symbolSelection.size > 0 && [...state.symbolSelection].every(i => state.symbolCells[i] && state.symbolCells[i].free);
// The pill's name: a free layer by its kind (Tape, Photo or SVG), several free layers "N layers", else the cells.
const FREE_WORD = { tape: 'Tape', photo: 'Photo or SVG' };
function selectionWord(n) {
  if (!allFreeSelected()) return n + (n === 1 ? ' cell' : ' cells');
  if (n > 1) return n + ' layers';
  const c = state.symbolCells[[...state.symbolSelection][0]];
  return FREE_WORD[c.source] || 'Free layer';
}
// A click on a free layer already selected (11-symbol-ui): its controls open again if they were closed.
export function selectionFreeOpen() {
  if (state.selOpen || !allFreeSelected()) return;
  state.selOpen = true; renderSelectionPanel(); showFreeControls();
}
// the Selection is the panel's last section: brought into view when a free layer opens it
function showFreeControls() { const sec = ctrl('sym-selection-section'); if (sec && !sec.hidden) sec.scrollIntoView({ block: 'start' }); }
// The canvas selection changed by hand (11-symbol-ui): the panel closes (open for free layers), the draft ends.
export function selectionTouched(last) {
  if (last != null) state.selLast = last;
  state.selOpen = allFreeSelected(); state.selPick = null; state.selDraft = null; hoverRule = null;
  renderSelectionPanel();
  if (state.selOpen) showFreeControls();
}
function openSelection() {
  if (!state.symbolSelection.size) return;
  state.selOpen = true;
  renderSymbolCanvasOnly(); renderCellPropertiesPanel(); renderSelectionPanel();
}
function openSaved(i) {
  const z = savedList()[i]; if (!z) return;
  const idxs = zoneCells(z.when, ctxsNow());
  state.symbolSelection = new Set(idxs); state.selLast = idxs.length ? Math.max(...idxs) : null;
  state.selPick = i; state.selDraft = null; state.selOpen = true;
  renderSymbolCanvasOnly(); renderCellPropertiesPanel(); renderSelectionPanel();
}
function closeSelection() {
  state.selOpen = false; state.selPick = null; state.selDraft = null; hoverRule = null;
  renderSymbolCanvasOnly(); renderSelectionPanel();
}

// ── Content: items A, B, C… ──────────────────────────────────
// Dropped on the square drop target (15-export-library-view), or picked with Choose content (one item, the old way).
function itemFor(kind, name) {
  if (kind === 'component') return LIBRARY.peek()[name] ? { kind, name } : null;
  if (kind === 'pose') {   // the Element on the Element step, in one of its poses (the Library rail's Element group, Oct 28, 2026)
    const k = elementPoses().findIndex(p => p[3] === name), i = k < 0 ? 0 : k;   // any other name: the Element as it is (the rail's tile when none is saved, Oct 29, 2026)
    const p = elementPosePatch(i)({});
    return { kind: 'element', name: k < 0 ? name : 'Element · ' + name, entry: { seed: p.seedParams, orientation: { rotation: p.rotation, flipH: p.flipH, flipV: p.flipV } } };
  }
  const e = ELEMENT_LIB.read()[name];
  return e && e.seed ? { kind: 'element', name, entry: clone(e) } : null;
}
function setItems(items) {
  const z = current(), prev = z.fill && z.fill.arrange;
  if (!items.length) z.fill = null;
  else z.fill = { arrange: { rule: (prev && prev.rule) || 'checker', walk: prev && prev.walk, seq: prev && prev.seq, seed: (prev && prev.seed) || newSeed(), fit: (prev && prev.fit) || live.contentOverlayFit, pool: items, local: true } };
  applySelectionsNow();
  renderSelectionPanel();
}
export function selectionDrop(kind, name) {
  if (!state.symbolSelection.size) return;
  const it = itemFor(kind, name); if (!it) return;
  if (!state.selOpen) state.selOpen = true;
  if (selectionHas(kind, name)) return;   // already one of the items: nothing to add (O-163)
  setItems([...itemsOf(current()), it]);
}
// A saved Symbol dragged onto a cell (Oct 28, 2026): pasted cell by cell, its 4 central cells from that cell — as
// Compose does (symbolPastePlan); what falls outside the grid is cut.
export function symbolPaste(name, idx) {
  const entry = SYMBOL_LIBRARY.read()[name], ctxs = ctxsNow(); if (!entry || !ctxs[idx]) return;
  const plan = symbolPastePlan(entry, ctxs, [ctxs[idx].row, ctxs[idx].col]);
  plan.forEach(([ti, c]) => { const cell = state.symbolCells[ti]; if (cell && !cell.locked) state.symbolCells[ti] = withPlacementDefaults(clone(c)); });
  renderSymbol();
}
// An asset placed on a cell (Oct 28, 2026): its cells pasted with its top-left cell there; past the edge it is cut, a locked
// cell stays. opts.quiet: the Brush's stamp (the stroke's end redraws).
export function assetPaste(name, idx, opts) {
  const entry = ASSET_LIBRARY.read()[name], ctxs = ctxsNow(); if (!entry || !ctxs[idx]) return;
  assetPastePlan(entry, ctxs, [ctxs[idx].row, ctxs[idx].col]).forEach(([ti, c]) => { const cell = state.symbolCells[ti]; if (cell && !cell.locked) state.symbolCells[ti] = withPlacementDefaults(clone(c)); });
  if (opts && opts.quiet) renderSymbolCanvasOnly(); else renderSymbol();
}
const thumbOf = it => { try { if (it.tpl) return it.tpl.source === 'component' ? componentThumbSVG(it.tpl.componentName) : ''; if (it.kind === 'element') return it.entry && !it.entry.thumb && it.entry.seed ? savedElementEntrySVG(it.entry) : savedElementThumb(it.entry); return componentThumbSVG(it.name); } catch (e) { return ''; } };

// ── Arrange ──────────────────────────────────────────────────
const SEQ_LABEL = { ABC: 'A B C', ABB: 'A B B', AABB: 'A A B B', ABCB: 'A B C B' };
const arrKey = a => (a.rule === 'rhythm' ? 'rhythm:' + (a.walk || 'reading') : a.rule);
const specOf = key => (key.startsWith('rhythm:') ? { rule: 'rhythm', walk: key.slice(7) } : { rule: key });
let hoverRule = null;   // a tile under the pointer: its letters shown on the canvas
function lettersFor(spec, n) {
  const grid = getSymbolGrid(); if (!grid || !state.symbolSelection.size) return new Map();
  const idxs = [...state.symbolSelection], seq = (current().fill && current().fill.arrange && current().fill.arrange.seq) || 'ABC';
  return arrangeLetters(idxs, symbolCellContext(grid), zoneContexts(grid), n, { ...spec, seq }, Organica.mulberry32(7));
}
// A tile: the selection's own cells, drawn small, each in its letter's tint (ink at 85 / 50 / 20 % on paper) with the letter.
const TINTS = [85, 50, 20, 70, 35];
function tileSVG(spec, n) {
  const grid = getSymbolGrid(), L = lettersFor(spec, n), PL = poolLetters(itemsOf(current()));
  if (!grid || !L.size) return '';
  const cells = [...L.keys()].map(i => grid.cells[i]).filter(Boolean);
  const box = c => (c.points ? c.points.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]) : [c.x, c.y, c.x + c.width, c.y + c.height]);
  const B = cells.map(box).reduce((b, x) => [Math.min(b[0], x[0]), Math.min(b[1], x[1]), Math.max(b[2], x[2]), Math.max(b[3], x[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  const w = B[2] - B[0] || 1, h = B[3] - B[1] || 1, pad = 0.04 * Math.max(w, h);
  let s = '';
  L.forEach((k, i) => {
    const c = grid.cells[i]; if (!c) return;
    const tint = `color-mix(in srgb, var(--ink) ${TINTS[k % TINTS.length]}%, var(--paper))`;
    const shape = c.points ? `<polygon points="${c.points.map(p => p.join(',')).join(' ')}"` : `<rect x="${c.x}" y="${c.y}" width="${c.width}" height="${c.height}"`;
    const b = box(c), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, fs = 0.5 * Math.min(b[2] - b[0], b[3] - b[1]);
    s += `${shape} style="fill:${tint};stroke:var(--paper)" stroke-width="${(0.012 * Math.max(w, h)).toFixed(2)}"/>`;
    if (L.size <= 64) s += `<text x="${cx}" y="${cy}" font-size="${fs.toFixed(2)}" text-anchor="middle" dominant-baseline="central" style="fill:${TINTS[k % TINTS.length] >= 50 ? 'var(--paper)' : 'var(--ink)'};font-family:var(--font-display)">${PL[k] || LETTER(k)}</text>`;
  });
  return `<svg viewBox="${B[0] - pad} ${B[1] - pad} ${w + 2 * pad} ${h + 2 * pad}" aria-hidden="true">${s}</svg>`;
}
// The hovered tile's letters on the canvas itself (screen only).
export function selectionLettersSVG() {
  if (!hoverRule || !state.selOpen) return '';
  const grid = getSymbolGrid(), n = itemsOf(current()).length; if (!grid || n < 2) return '';
  const F = symbolFrame(grid), L = lettersFor(specOf(hoverRule), n), PL = poolLetters(itemsOf(current()));
  let s = '';
  L.forEach((k, i) => {
    const c = grid.cells[i]; if (!c) return;
    const b = c.points ? c.points.reduce((t, p) => [Math.min(t[0], p[0]), Math.min(t[1], p[1]), Math.max(t[2], p[0]), Math.max(t[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]) : [c.x, c.y, c.x + c.width, c.y + c.height];
    const fs = 0.45 * Math.min(b[2] - b[0], b[3] - b[1]);
    s += `<text class="fvs-sel-letter" x="${F.X((b[0] + b[2]) / 2).toFixed(2)}" y="${F.Y((b[1] + b[3]) / 2).toFixed(2)}" font-size="${fs.toFixed(2)}">${PL[k] || LETTER(k)}</text>`;
  });
  return `<g aria-hidden="true">${s}</g>`;
}
// Show letters (the floatbar's View): every filled cell's letter, on screen only — a hovered Arrange tile's own letters win.
export function symbolLettersSVG() {
  if (!state.symbolView.letters || (hoverRule && state.selOpen)) return '';
  const grid = getSymbolGrid(); if (!grid) return '';
  const F = symbolFrame(grid), keys = letterKeys();
  let s = '';
  grid.cells.forEach((c, i) => {
    const k = contentKey(state.symbolCells[i]); if (!k || !c) return;
    const b = c.points ? c.points.reduce((t, p) => [Math.min(t[0], p[0]), Math.min(t[1], p[1]), Math.max(t[2], p[0]), Math.max(t[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]) : [c.x, c.y, c.x + c.width, c.y + c.height];
    const fs = 0.45 * Math.min(b[2] - b[0], b[3] - b[1]);
    s += `<text class="fvs-sel-letter" x="${F.X((b[0] + b[2]) / 2).toFixed(2)}" y="${F.Y((b[1] + b[3]) / 2).toFixed(2)}" font-size="${fs.toFixed(2)}">${LETTER(keys.indexOf(k))}</text>`;
  });
  return `<g aria-hidden="true">${s}</g>`;
}

// ── Rule ─────────────────────────────────────────────────────
function readRule() {
  const name = pv('sel-symbol-rule'), r = SYMBOL_RULES[name];
  return { name, params: r ? r.read() : {}, seed: parseInt(pv('num-rule-seed'), 10) || 0, vary: { rotation: ctrl('chk-rule-rotation').checked, flip: ctrl('chk-rule-flip').checked, scale: ctrl('chk-rule-scale').checked } };
}
// A Rule-block control changed while the Selection section shows a Symbol rule: it edits that rule (11-symbol-ui
// applySymbolRule asks first). → true when it did.
export function selectionRuleEdit() {
  if (!state.selOpen) return false;
  const z = current(); if (!z.rule || !z.rule.symbolRule) return false;
  z.rule = { symbolRule: readRule() };
  applySelectionsNow();
  return true;
}
function ruleOptions() {
  const grid = getSymbolGrid(), ctxs = ctxsNow(), idxs = [...state.symbolSelection], groups = new Map(), rng = Organica.mulberry32(1);
  if (!grid || !idxs.length) return groups;
  Object.entries(ZONE_FOLLOW).forEach(([id, G]) => {
    if (id === 'rhythm') return;   // Rhythm is an Arrange (it takes the items)
    if (G.applies && !G.applies(grid, idxs, ctxs)) return;
    (G.space ? G.space(grid, idxs, ctxs, rng) : [{}]).forEach(params => {
      const list = groups.get(G.label) || []; list.push({ v: id + '|' + JSON.stringify(params), t: (G.caption ? G.caption(params) : G.label) + (G.words && G.words(params) ? ' — ' + G.words(params) : '') }); groups.set(G.label, list);
    });
  });
  if (groups.has('Field')) groups.get('Field').push(...['content', 'turn', 'scale', 'empty'].map(drive => ({ v: 'photo|' + drive, t: 'Field · a photo → ' + { content: 'which content', turn: 'the turn', scale: 'the size', empty: 'holes' }[drive] + '…' })));
  return groups;
}
function pickPhoto(drive) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; if (!f) { renderSelectionPanel(); return; }
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const N = 32, cv = document.createElement('canvas'); cv.width = N; cv.height = N;
      const g = cv.getContext('2d'), sq = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - sq) / 2, (img.height - sq) / 2, sq, sq, 0, 0, N, N);
      const d = g.getImageData(0, 0, N, N).data; let bin = '';
      for (let k = 0; k < N * N; k++) bin += String.fromCharCode(Math.round(0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]));
      URL.revokeObjectURL(url);
      current().rule = { follow: { id: 'field', params: { signal: 'photo', lum: btoa(bin), drive }, seed: newSeed() } };
      applySelectionsNow(); renderSelectionPanel();
    };
    img.src = url;
  });
  inp.click();
}
// A Suggest variation clicked while a selection is open: the selection takes what the variation gave it.
export function selectionTakeDos(dos) {
  if (!state.selOpen || !dos || !dos.length) return;
  const z = current();
  dos.forEach(d => { if (d.symbolRule || d.follow) z.rule = clone(d); else z.fill = clone(d); });
  renderSelectionPanel();
}

// ── The panel ────────────────────────────────────────────────
export function renderSelectionPanel() {
  const sec = ctrl('sym-selection-section'); if (!sec) return;
  const n = state.symbolSelection.size, open = state.selOpen && n > 0;
  sec.hidden = !open;
  if (!open) { parkRuleBlock(); return; }
  const z = current(), saved = state.selPick != null, items = itemsOf(z);
  ctrl('sel-title').textContent = saved ? (z.name || 'Selection ' + (state.selPick + 1)) : 'Selection';   // no count (Diego, Dec 1, 2026): it is on the canvas box and in Clear's name
  const locked = [...state.symbolSelection].every(i => state.symbolCells[i] && state.symbolCells[i].locked);
  // the header names what is picked (Dec 6, 2026 — the More cleanup, O-159…O-166): a free layer is no cell
  const sc = selCells(), freeN = sc.filter(([, c]) => c.free).length, gridN = sc.length - freeN, onlyFree = freeN > 0 && !gridN;
  ctrl('btn-sel-lock').setAttribute('aria-label', onlyFree ? (freeN === 1 ? 'Lock free layer' : 'Lock free layers') : 'Lock cells');
  ctrl('btn-sel-lock').setAttribute('aria-pressed', String(locked));   // pressed carries the state
  ctrl('btn-sel-lock').innerHTML = Organica.icons.get(locked ? 'lock-filled' : 'lock');   // an icon toggle: the drawing shows it
  ctrl('btn-sel-save').hidden = saved || onlyFree;   // a selection is grid places: a free layer has none
  ctrl('btn-sel-asset').hidden = sc.some(([, c]) => c.source === 'tape');   // a Tape holds nothing to keep
  ctrl('btn-sel-rename').hidden = !saved;
  ctrl('btn-sel-delete').hidden = !saved;
  ctrl('btn-sel-clear').setAttribute('aria-label', 'Clear ' + gridN + (gridN === 1 ? ' cell' : ' cells'));   // the grid cells only (O-161)
  ctrl('btn-sel-clear').hidden = !gridN;
  const freeLocked = sc.filter(([, c]) => c.free && c.locked).length;
  ctrl('btn-sel-delete-free').hidden = !onlyFree;   // the same last slot: Clear for cells, Delete for free layers
  ctrl('btn-sel-delete-free').setAttribute('aria-label', freeN === 1 ? 'Delete free layer' : 'Delete ' + freeN + ' free layers');
  ctrl('btn-sel-delete-free').disabled = onlyFree && freeLocked === freeN;
  syncSelOrder(); syncSelFree(); syncSelTransformIcons();
  // items
  const PL = poolLetters(items);
  ctrl('sel-items').innerHTML = items.length ? items.map((it, k) => `<div class="org-layer-card org-layer-card--flush fvs-sel-item" role="listitem"><div class="org-layer-card__head">
      <span class="fvs-sel-item__letter" aria-hidden="true">${PL[k]}</span><span class="fvs-sel-item__thumb" aria-hidden="true">${thumbOf(it)}</span>
      <span class="org-layer-card__title">${esc(it.label || it.name || 'Item')}</span>
      <button type="button" class="org-btn org-btn--sm org-btn--icon" data-act="up" data-k="${k}" aria-label="Move ${PL[k]} earlier"${k === 0 ? ' disabled' : ''}>${Organica.icons.get('chevron-up')}</button>
      <button type="button" class="org-btn org-btn--sm org-btn--icon" data-act="del" data-k="${k}" aria-label="Remove ${PL[k]}">${Organica.icons.get('close')}</button></div></div>`).join('')
    : '';
  ctrl('sel-content-block').hidden = !items.length;
  // arrange
  const multi = items.length >= 2, a = z.fill && z.fill.arrange;
  ctrl('sel-arrange-block').hidden = !multi;
  if (multi) {
    const cur = a ? arrKey(a) : '';
    const keys = [...SEL_ARRANGE.filter(r => SYMBOL_ARRANGE[r] || r === 'random'), ...SEL_WALKS.map(w => 'rhythm:' + w)];
    ctrl('sel-arrange').innerHTML = keys.map(key => {
      const label = key.startsWith('rhythm:') ? 'Rhythm · ' + WALK_LABEL[key.slice(7)] : ARR_LABEL[key];
      return `<button type="button" class="fvs-suggest__item fvs-arrange-tile${key === cur ? ' is-current' : ''}" data-arr="${key}" aria-pressed="${key === cur}" aria-label="Arrange: ${esc(label)}"><span class="fvs-arrange-tile__map org-stage" data-theme="light">${tileSVG(specOf(key), items.length)}</span><span class="fvs-arrange-tile__label">${esc(label)}</span></button>`;
    }).join('');
    ctrl('sel-seq-row').hidden = !(a && a.rule === 'rhythm');
    ctrl('sel-seq').querySelectorAll('[data-seq]').forEach(b => { const on = b.dataset.seq === ((a && a.seq) || 'ABC'); b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  }
  // rule
  const groups = ruleOptions(), r = z.rule;
  const fp = r && r.follow && r.follow.params, curR = !r ? '' : r.symbolRule ? 'rule|' + r.symbolRule.name : r.follow.id === 'field' && fp && fp.signal === 'photo' ? 'photo|' + fp.drive : r.follow.id + '|' + JSON.stringify(fp || {});
  const ruleNames = [...ctrl('sel-symbol-rule').options].map(o => ({ v: 'rule|' + o.value, t: o.textContent }));
  ctrl('sel-sel-rule').innerHTML = '<option value="">None</option>'
    + `<optgroup label="Turns and flips">${ruleNames.map(o => `<option value="${esc(o.v)}"${o.v === curR ? ' selected' : ''}>${esc(o.t)}</option>`).join('')}</optgroup>`
    + [...groups].map(([g, list]) => `<optgroup label="${esc(g)}">${list.map(o => `<option value="${esc(o.v)}"${o.v === curR ? ' selected' : ''}>${esc(o.t)}</option>`).join('')}</optgroup>`).join('');
  const rb = ctrl('symbol-rule-block');
  if (r && r.symbolRule) {
    if (rb.parentElement !== ctrl('sel-rule-host')) ctrl('sel-rule-host').appendChild(rb);
    rb.classList.add('is-selection'); rb.hidden = false;
    if (!rb._syncing) {
      rb._syncing = true;
      const sr = r.symbolRule;
      ctrl('sel-symbol-rule').value = sr.name;
      (SYMBOL_RULES[sr.name] ? SYMBOL_RULES[sr.name].fields : []).forEach(f => {
        const el = ctrl(f.id), v = sr.params ? sr.params[f.key] : undefined; if (!el || v === undefined) return;
        if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v);
        const out = ctrl(f.id.replace(/^rg-/, 'v-')); if (out && f.id.startsWith('rg-')) out.textContent = el.value;
      });
      if (sr.vary) { ctrl('chk-rule-rotation').checked = sr.vary.rotation !== false; ctrl('chk-rule-flip').checked = !!sr.vary.flip; ctrl('chk-rule-scale').checked = !!sr.vary.scale; }
      ctrl('num-rule-seed').value = sr.seed;
      syncSymbolRuleUI();
      rb._syncing = false;
    }
  } else parkRuleBlock();
}
function parkRuleBlock() { const rb = ctrl('symbol-rule-block'); if (rb) rb.hidden = true; }

// ── On the canvas: a box per selection in the sheet's left margin (Diego, Oct 28, 2026 — after a reference of labelled
// pills wired to their targets): a pill = the items' thumbnails (or three dots when it has none) · its name · what it does,
// a port dot at its end and a coloured wire to the selection, ending in a ringed dot on the selection's left edge, level
// with the last picked cell. The pill of the selection on show is its drop target (rail drags = items A, B, C…). Pills
// stack down the margin in the order of their cells and never overlap. Colour: the selection on show is content (it takes
// content); the saved ones --mid, faded until hovered — a --port-* colour names a node type (design-system CONSULT, Oct 28;
// a colour per selection would need a categorical palette: O-79 k).
const colourOf = saved => (saved ? '--mid' : '--port-content');
function doesText(z) {
  if (z.rule && z.rule.symbolRule) return ((ctrl('sel-symbol-rule').querySelector(`option[value="${CSS.escape(z.rule.symbolRule.name)}"]`) || {}).textContent || 'Rule');
  if (z.rule && z.rule.follow) { const G = ZONE_FOLLOW[z.rule.follow.id]; return G ? (G.caption ? G.caption(z.rule.follow.params || {}) : G.label) : 'Rule'; }
  const a = z.fill && z.fill.arrange;
  if (a && a.pool && a.pool.length > 1) return a.rule === 'rhythm' ? 'Rhythm · ' + (WALK_LABEL[a.walk] || 'Reading') : ARR_LABEL[a.rule] || 'Arranged';
  if (a && a.pool && a.pool.length === 1) return a.pool[0].label || a.pool[0].name || 'One content';
  if (z.fill && z.fill.empty) return 'Empty';
  return 'Drop here';
}
export function selectionOverlay() {
  const frame = ctrl('symbol-frame'), old = document.getElementById('sym-sel-overlay');
  if (old) old.remove();
  syncSelBar();
  const grid = getSymbolGrid(), svgEl = frame && frame.querySelector('svg');
  if (!grid || !svgEl || state.activeTier !== 'symbol') return;
  const F = symbolFrame(grid), svgR = svgEl.getBoundingClientRect(), frameR = frame.getBoundingClientRect();
  if (!svgR.width) return;
  const zoom = parseFloat(getComputedStyle(frame).getPropertyValue('--nc-zoom')) || 1;
  const scale = Math.min(svgR.width / F.w, svgR.height / F.h) / zoom;
  const offX = (svgR.left - frameR.left) / zoom + (svgR.width / zoom - F.w * scale) / 2, offY = (svgR.top - frameR.top) / zoom + (svgR.height / zoom - F.h * scale) / 2;
  freeHandle(frame, F, scale, offX, offY);   // the free layers' handle (§3 step 2)
  const tok = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0;
  const gap = 2.5 * (tok('--space-8') || 32), gapV = tok('--space-2') || 6;   // clear of the row % labels in the same margin
  const ctxs = zoneContexts(grid);
  const boxOf = i => {
    const fc = state.symbolCells[i];
    if (fc && fc.free) { const r = freeBounds(freeBox(fc, F)); return [offX + r.x * scale, offY + r.y * scale, offX + (r.x + r.w) * scale, offY + (r.y + r.h) * scale]; }   // a free layer: its own box
    const c = grid.cells[i]; if (!c) return null; const b = c.points ? c.points.reduce((t, p) => [Math.min(t[0], p[0]), Math.min(t[1], p[1]), Math.max(t[2], p[0]), Math.max(t[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]) : [c.x, c.y, c.x + c.width, c.y + c.height]; return [offX + F.X(b[0]) * scale, offY + F.Y(b[1]) * scale, offX + F.X(b[2]) * scale, offY + F.Y(b[3]) * scale]; };
  // where a selection's wire lands: the left edge of its leftmost cell on the last picked cell's row
  const endOf = (idxs, last) => {
    const row = ctxs[last] && ctxs[last].row, same = row != null ? idxs.filter(i => ctxs[i] && ctxs[i].row === row) : [last];
    const lb = same.map(boxOf).filter(Boolean).sort((a, b) => a[0] - b[0])[0] || boxOf(last);
    return lb ? [lb[0], (lb[1] + lb[3]) / 2] : null;
  };
  const list = [];
  savedList().forEach((z, k) => {
    if (k === state.selPick) return;
    const idxs = zoneCells(z.when, ctxs); if (!idxs.length) return;
    const end = endOf(idxs, Math.max(...idxs)); if (end) list.push({ z, k, end, saved: true, n: idxs.length });
  });
  // the selection on show has the bar (Dec 6, 2026 — O-151…O-157), no pill: only the saved ones keep theirs
  if (!list.length) return;
  const wrap = document.createElement('div');
  wrap.id = 'sym-sel-overlay'; wrap.className = 'fvs-sel-overlay';
  frame.appendChild(wrap);
  const x = offX - gap;
  list.forEach(e => {
    const b = document.createElement('button'), z = e.z, items = itemsOf(z);
    b.type = 'button';
    b.className = 'fvs-sel-pill fvs-sel-saved';   // only saved selections have a pill now
    b.style.setProperty('--port-c', `var(${colourOf(e.saved)})`);
    const name = e.k != null ? (savedList()[e.k].name || 'Selection ' + (e.k + 1)) : selectionWord(e.n), does = doesText(z);
    if (e.saved) { b.dataset.saved = String(e.k); b.setAttribute('aria-label', 'Open ' + name + ', ' + does); }
    const glyph = items.length ? items.slice(0, 3).map(it => `<span class="fvs-sel-pill__thumb">${thumbOf(it)}</span>`).join('') : '<span class="fvs-sel-pill__dots"><i></i><i></i><i></i></span>';
    b.innerHTML = `<span class="fvs-sel-pill__glyph" aria-hidden="true">${glyph}</span><span class="fvs-sel-pill__name">${esc(name)}</span><span class="fvs-sel-pill__value">${esc(does)}</span><span class="nc-port__dot fvs-sel-pill__port" aria-hidden="true"></span>`;
    b.style.left = x.toFixed(1) + 'px';
    wrap.appendChild(b);
    e.el = b; e.h0 = b.offsetHeight || 24; e.h = e.h0 / zoom;   // drawn at screen size (scale 1 / zoom): its height on the board
  });
  // stack: in the order of their cells, pushed down so none overlaps the one above
  list.sort((a, b) => a.end[1] - b.end[1]);
  let prev = -Infinity;
  list.forEach(e => { e.y = Math.max(e.end[1], prev + e.h + gapV); prev = e.y; e.el.style.top = (e.y - e.h0 / 2).toFixed(1) + 'px'; });
  let wires = '';
  list.forEach(e => {
    wires += `<path class="nc-wire${e.saved ? ' nc-wire--faint' : ' nc-wire--list'}" style="--wire-c: var(${colourOf(e.saved)})" d="${Organica.nodeCanvas.wirePath(x, e.y, e.end[0], e.end[1])}"/>`;
    const d = document.createElement('span');
    d.className = 'nc-port__dot fvs-sel-end'; d.setAttribute('aria-hidden', 'true');
    d.className += e.saved ? ' is-saved' : '';
    d.style.setProperty('--port-c', `var(${colourOf(e.saved)})`); d.style.left = e.end[0].toFixed(1) + 'px'; d.style.top = e.end[1].toFixed(1) + 'px';
    wrap.appendChild(d);
  });
  wrap.insertAdjacentHTML('afterbegin', `<svg class="nc-wires fvs-sel-wires" aria-hidden="true">${wires}</svg>`);
}

// ── Events ───────────────────────────────────────────────────
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.fvs-sel-overlay')) e.stopPropagation(); }, true);   // a dot is no marquee
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.fvs-sel-overlay .fvs-sel-pill'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.saved != null) { openSaved(+b.dataset.saved); return; }
  if (state.selOpen) closeSelection(); else openSelection();
}, true);
// Front / back (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §1): the selected cells' own order (`z`), through the same
// planCellOrder as Component Edit. Only the cells that draw take part (an empty cell, a cell a span covers do not); under
// Blend › Multiply the order changes nothing, so both buttons are off and the hint says why. Undo: a settled edit.
const ORDER_HINT = {
  multiply: 'With Blend Multiply the order changes nothing: every ink shows through.',
};
const orderCounts = () => { const L = currentSpanLayout(); return i => { const c = state.symbolCells[i]; return !!c && c.source !== 'empty' && L.covered[i] == null; }; };
function selOrder(d) {
  if (state.symbolOverlap.blend === 'multiply' || (rt.symbolEdit && !rt.symbolEdit.soft)) return false;
  const plan = planCellOrder(state.symbolCells, state.symbolSelection, d, orderCounts());
  if (!plan) return false;
  applyCellOrder(state.symbolCells, plan);
  renderSymbolCanvasOnly(); syncSelOrder();
  return true;
}
function syncSelOrder() {
  const blend = state.symbolOverlap.blend, multiply = blend === 'multiply';
  const st = multiply ? { forward: false, backward: false } : cellOrderState(state.symbolCells, state.symbolSelection, orderCounts());
  ctrl('btn-sel-forward').disabled = !st.forward;
  ctrl('btn-sel-backward').disabled = !st.backward;
  // on grid cells the order changes something only where cells meet: Overlap, or a content over several cells (O-159…O-166);
  // a free layer always lies over the grid, so it keeps the row (the bar and ⌥↑ / ⌥↓ press these buttons)
  const L = currentSpanLayout(), spans = Object.values(L.covered || {}).some(v => v != null);
  const freeSel = [...state.symbolSelection].some(i => state.symbolCells[i] && state.symbolCells[i].free);
  ctrl('row-sel-order').hidden = !freeSel && !(state.symbolOverlap.amount > 0) && !spans;
  const hint = multiply ? ORDER_HINT.multiply : '';   // the Paper-under hint left (Diego, Dec 1, 2026)
  ctrl('sel-order-hint').textContent = hint; ctrl('sel-order-hint').hidden = !hint;
}
// ── The free layers' handle (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §3 step 2; Diego: turn from outside the corners) ──
// Only free layers selected: a box over them (one layer: its own box, turned with it; several: the box around them all).
// Drag inside = move (⇧ along one axis); a corner = size from the opposite corner (⇧ keeps the proportion, ⌥ held during
// the drag sizes from the centre — ⌥ at the press pans the board); just outside a corner = turn (⇧ in 15° steps). The
// arrow keys nudge by 1 % of the sheet (⇧ 10 %). An HTML layer over the sheet, never in the export; the sheet redraws
// on every step (one frame at a time) and Undo keeps the gesture as one settled edit.
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const freeOnly = () => { const idxs = [...state.symbolSelection].filter(i => state.symbolCells[i] && state.symbolCells[i].free); return idxs.length && idxs.length === state.symbolSelection.size ? idxs : []; };
let freeDrag = null, freeRaf = 0;
function groupBox(idxs, F) {
  if (idxs.length === 1) return freeBox(state.symbolCells[idxs[0]], F);
  const rs = idxs.map(i => freeBounds(freeBox(state.symbolCells[i], F)));
  const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)), x1 = Math.max(...rs.map(r => r.x + r.w)), y1 = Math.max(...rs.map(r => r.y + r.h));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, rotation: 0 };
}
function freeHandle(frame, F, scale, offX, offY) {
  const old = document.getElementById('sym-free-handle');
  if (old) old.remove();
  const idxs = freeOnly();
  if (!idxs.length || (rt.symbolEdit && !rt.symbolEdit.soft)) return;
  const b = groupBox(idxs, F);
  const wrap = document.createElement('div');
  wrap.id = 'sym-free-handle'; wrap.className = 'fvs-sel-overlay';
  wrap.dataset.theme = 'light';   // drawn on the work sheet, which stays light in both themes
  const box = document.createElement('div');
  box.className = 'fvs-free-handle';
  box.setAttribute('aria-hidden', 'true');   // the keyboard path: the arrow keys and the panel's rows
  Object.assign(box.style, { left: (offX + (b.cx - b.w / 2) * scale).toFixed(2) + 'px', top: (offY + (b.cy - b.h / 2) * scale).toFixed(2) + 'px', width: (b.w * scale).toFixed(2) + 'px', height: (b.h * scale).toFixed(2) + 'px', rotate: b.rotation + 'deg' });
  box.dataset.act = 'move';
  CORNERS.forEach(([u, v], k) => {
    const pos = { left: u < 0 ? '0%' : '100%', top: v < 0 ? '0%' : '100%' };
    const turn = document.createElement('span');
    turn.className = 'fvs-free-handle__turn'; turn.dataset.act = 'turn'; turn.dataset.k = k;
    turn.style.setProperty('--u', u); turn.style.setProperty('--v', v); Object.assign(turn.style, pos);
    const grip = document.createElement('span');
    const diag = ((((u === v ? 45 : 135) + b.rotation) % 180) + 180) % 180;   // which resize cursor reads right at this turn
    grip.className = 'fvs-free-handle__grip ' + (diag < 22.5 || diag >= 157.5 ? 'is-ew' : diag < 67.5 ? 'is-nwse' : diag < 112.5 ? 'is-ns' : 'is-nesw');
    grip.dataset.act = 'size'; grip.dataset.k = k; Object.assign(grip.style, pos);
    box.append(turn, grip);
  });
  wrap.appendChild(box);
  frame.appendChild(wrap);
  box.addEventListener('pointerdown', e => freeDown(e, idxs, F, scale, offX, offY, frame));
  box.addEventListener('dblclick', () => { if (idxs.length === 1 && hooks.symbolDoublePress) hooks.symbolDoublePress(idxs[0]); });
}
function freeDown(e, idxs, F, scale, offX, offY, frame) {
  if (e.button !== 0) return;
  const movable = idxs.filter(i => !state.symbolCells[i].locked);   // a locked cell does not move (§1)
  if (!movable.length) return;
  e.preventDefault(); e.stopPropagation();
  const t = e.target.closest('[data-act]'), act = t ? t.dataset.act : 'move';
  const zoom = parseFloat(getComputedStyle(frame).getPropertyValue('--nc-zoom')) || 1, fr = frame.getBoundingClientRect();
  const at = ev => [((ev.clientX - fr.left) / zoom - offX) / scale, ((ev.clientY - fr.top) / zoom - offY) / scale];   // sheet units
  freeDrag = {
    act, k: t && t.dataset.k != null ? +t.dataset.k : -1, at, p0: at(e), F, box: groupBox(idxs, F), idxs,
    start: movable.map(i => ({ i, f: { ...state.symbolCells[i].free }, rot: state.symbolCells[i].rotation || 0 })),
  };
  document.body.classList.add('fvs-free-dragging');
  document.body.dataset.freeAct = act === 'size' ? (t.className.match(/is-(ew|ns|nwse|nesw)/) || [, 'nwse'])[1] : act;   // the cursor says what the drag does, all the way
  window.addEventListener('pointermove', freeMove);
  window.addEventListener('pointerup', freeUp, { once: true });
  window.addEventListener('pointercancel', freeUp, { once: true });
}
const rotP = (x, y, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
function freeMove(e) {
  const D = freeDrag;
  if (!D) return;
  const p = D.at(e), F = D.F, B = D.box, MIN = 0.002;
  let du = p[0] - D.p0[0], dv = p[1] - D.p0[1];
  const cellOf = s => state.symbolCells[s.i];
  if (D.act === 'move') {
    if (e.shiftKey) { if (Math.abs(du) > Math.abs(dv)) dv = 0; else du = 0; }
    D.start.forEach(s => { const f = cellOf(s).free; f.x = s.f.x + du / F.w; f.y = s.f.y + dv / F.h; });
  } else if (D.act === 'turn') {
    let d = (Math.atan2(p[1] - B.cy, p[0] - B.cx) - Math.atan2(D.p0[1] - B.cy, D.p0[0] - B.cx)) * 180 / Math.PI;
    if (e.shiftKey) d = Math.round((B.rotation + d) / 15) * 15 - B.rotation;
    D.start.forEach(s => {
      const c = cellOf(s), q = rotP(s.f.x * F.w - B.cx, s.f.y * F.h - B.cy, d);
      c.free.x = (B.cx + q[0]) / F.w; c.free.y = (B.cy + q[1]) / F.h;
      c.rotation = Math.round(((((s.rot + d) % 360) + 540) % 360 - 180) * 100) / 100;
    });
  } else {   // size: in the box's own frame, from the opposite corner (⌥ during the drag: from the centre)
    const [u, v] = CORNERS[D.k], l = rotP(p[0] - B.cx, p[1] - B.cy, -B.rotation), mid = e.altKey;
    const ax = mid ? 0 : -u * B.w / 2, ay = mid ? 0 : -v * B.h / 2;
    let w = Math.max(MIN * F.w, (mid ? 2 : 1) * u * (l[0] - ax)), h = Math.max(MIN * F.h, (mid ? 2 : 1) * v * (l[1] - ay));
    if (e.shiftKey) { const k = Math.max(w / B.w, h / B.h); w = B.w * k; h = B.h * k; }
    const kx = w / B.w, ky = h / B.h, c = rotP(ax + u * w / 2 * (mid ? 0 : 1), ay + v * h / 2 * (mid ? 0 : 1), B.rotation);
    const ncx = B.cx + c[0], ncy = B.cy + c[1];
    D.start.forEach(s => {
      const cell = cellOf(s), o = rotP(s.f.x * F.w - B.cx, s.f.y * F.h - B.cy, -B.rotation), q = rotP(o[0] * kx, o[1] * ky, B.rotation);
      cell.free.x = (ncx + q[0]) / F.w; cell.free.y = (ncy + q[1]) / F.h; cell.free.w = s.f.w * kx; cell.free.h = s.f.h * ky;
    });
  }
  if (!freeRaf) freeRaf = requestAnimationFrame(() => { freeRaf = 0; renderSymbolCanvasOnly(); });
}
function freeUp() {
  window.removeEventListener('pointermove', freeMove);
  const D = freeDrag;
  freeDrag = null;
  // a press that moved nothing is a click on the selected free layer: its controls open again if they were closed
  if (D && D.act === 'move' && D.start.every(st => { const c = state.symbolCells[st.i]; return c && JSON.stringify(c.free) === JSON.stringify(st.f); })) selectionFreeOpen();
  document.body.classList.remove('fvs-free-dragging');
  delete document.body.dataset.freeAct;
  if (freeRaf) { cancelAnimationFrame(freeRaf); freeRaf = 0; }
  renderSymbolCanvasOnly(); renderCellPropertiesPanel();
}
// the arrow keys move the selected free layers (before the board's own nudge of the selected sheets)
window.addEventListener('keydown', e => {
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!arrow || state.activeTier !== 'symbol' || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || (t.closest && t.closest('.org-modal, #panel, .org-popover, [role="menu"], [role="listbox"], [role="radiogroup"]')))) return;
  const idxs = freeOnly();
  if (!idxs.length) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const step = e.shiftKey ? 0.1 : 0.01;
  idxs.forEach(i => { const c = state.symbolCells[i]; if (c.locked) return; c.free.x += arrow[0] * step; c.free.y += arrow[1] * step; });
  renderSymbolCanvasOnly(); renderCellPropertiesPanel();
}, true);
// Free layers (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §3; words: Diego + the DS consult): Detach takes the selected cells'
// contents off the grid where they are drawn (their cells are left empty); Back to the grid puts each free layer in its own
// cell if still empty, else the nearest empty one. Only free layers selected: X · Y · Width · Height · Rotation (% of the
// sheet) instead of the rows that place a content in its cell. Undo: a settled edit.
const GRID_HINT = {
  empty: 'Nothing to detach: the selected cells are empty.',
  locked: 'Locked cells stay on the grid.',
  noRoom: 'No empty cell to go back to: clear a cell first.',
  lockedFree: 'Locked free layers stay: unlock to delete.',
};
const FREE_HIDES = ['row-cellprop-rotation', 'row-cellprop-fit', 'row-cellprop-scale', 'row-cellprop-fixedsize', 'row-cellprop-overflow', 'row-cellprop-span', 'note-cellprop-span-cut', 'note-cellprop-turn', 'cellprop-pad', 'row-cellprop-move-x', 'row-cellprop-move-y', 'note-cellprop-repeat', 'row-cellprop-coveraxis'];
const selCells = () => [...state.symbolSelection].map(i => [i, state.symbolCells[i]]).filter(([, c]) => c);
function syncSelFree() {
  const all = selCells(), free = all.filter(([, c]) => c.free), grid = all.filter(([, c]) => !c.free);
  const detachable = grid.filter(([, c]) => c.source !== 'empty' && !c.locked);
  const emptyCells = gridPart(state.symbolCells).some(c => c && c.source === 'empty');
  const dHint = detachable.length || !grid.length ? '' : grid.length && grid.every(([, c]) => c.source === 'empty') ? GRID_HINT.empty : grid.length ? GRID_HINT.locked : '';
  const back = free.filter(([, c]) => c.source !== 'photo' && c.source !== 'tape');   // a photo and a tape stay free layers
  const aHint = back.length && !emptyCells ? GRID_HINT.noRoom : '';
  ctrl('btn-sel-detach').disabled = !detachable.length;
  ctrl('btn-sel-attach').disabled = !back.length || !emptyCells;
  ctrl('btn-sel-detach').hidden = !grid.length;   // nothing of that kind selected: hidden; there but unable (locked, empty): off with the hint
  ctrl('btn-sel-attach').hidden = !back.length;   // a Tape, a photo never go back: hidden, not off with a hint (O-159…O-166)
  const allLocked = free.length > 0 && !grid.length && free.every(([, c]) => c.locked);
  const hint = allLocked ? GRID_HINT.lockedFree : !detachable.length && dHint ? dHint : !free.length ? '' : aHint;
  ctrl('sel-grid-hint').textContent = hint; ctrl('sel-grid-hint').hidden = !hint;
  const only = free.length > 0 && !grid.length;
  ctrl('sel-free-place').hidden = !only;
  ctrl('note-sel-free-mixed').hidden = !(free.length && grid.length);
  const photos = only && free.every(([, c]) => c.source === 'photo');
  ctrl('sel-free-photo').hidden = !photos;
  if (photos) {
    const p = free[0][1], look = p.photoLook || 'normal';
    ctrl('seg-sel-photolook').querySelectorAll('[data-look]').forEach(b => { const on = b.dataset.look === look; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    ctrl('sel-sel-photoalg').value = p.photoAlg || 'fs';
    ctrl('sel-photoalg-row').hidden = ctrl('sel-photodot-row').hidden = look !== 'dither';
    ctrl('sel-photocontrast-row').hidden = look === 'normal';
    ctrl('rg-sel-photodot').value = p.photoDot || 1; ctrl('v-sel-photodot').textContent = p.photoDot || 1;
    ctrl('rg-sel-photocontrast').value = p.photoContrast || 0; ctrl('v-sel-photocontrast').textContent = p.photoContrast || 0;
    const locked = free.every(([, c]) => c.locked);   // a locked layer is not edited: the controls say so by being off
    ctrl('sel-free-photo').querySelectorAll('button, select, input').forEach(el => { el.disabled = locked; });
    ['row-cellprop-color', 'row-cellprop-color-override', 'cellprop-color-hint', 'row-cellprop-seedparams'].forEach(id => { const el = ctrl(id); if (el) el.hidden = true; });   // its colours are the file's, or the Palette's through Look
  }
  const tapes = only && free.every(([, c]) => c.source === 'tape');
  ctrl('sel-free-tape').hidden = !tapes;
  if (tapes) {
    const t = { ...PATTERN_DEFAULTS, ...(free[0][1].tape || {}) };
    ctrl('sel-sel-tape-pattern').value = t.patType;
    [['patspacing', 'patSpacing'], ['patweight', 'patWeight'], ['patangle', 'patAngle']].forEach(([id, k]) => { ctrl('rg-sel-tape-' + id).value = t[k]; ctrl('v-sel-tape-' + id).textContent = t[k]; });
    showTapeControls('sel-tape', t);
    const mode = tapeMode(t);   // Cut · Cut out · Ink (O-148); an old patCut reads Cut out
    ctrl('seg-sel-tape-mode').querySelectorAll('[data-mode]').forEach(b => { const on = b.dataset.mode === mode; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    ctrl('sel-tape-hint').textContent = TAPE_HINT[mode];
    ctrl('sel-tape-ink-row').hidden = mode !== 'ink';
    if (mode === 'ink') syncInkOptions('sel-sel-tape-ink', t.ink != null ? t.ink : -1);   // -1 = none picked yet: the last ink
    syncPatternRows('sel-tape', t.patType);
    ctrl('sel-tape-patangle-row').hidden = t.patType === 'concentric' || t.patType === 'contour';   // as the Element's block
    const locked = free.every(([, c]) => c.locked);
    ctrl('sel-free-tape').querySelectorAll('button, select, input').forEach(el => { el.disabled = locked; });
    // its ink is the Tape's own Ink row (Ink mode), never the cell Colour rows
    ['row-cellprop-color', 'row-cellprop-color-override', 'cellprop-color-hint', 'row-cellprop-seedparams'].forEach(id => { const el = ctrl(id); if (el) el.hidden = true; });
  }
  if (only) {
    FREE_HIDES.forEach(id => { const el = ctrl(id); if (el) el.hidden = true; });
    if (free.every(([, c]) => c.source === 'tape' || c.source === 'photo')) ctrl('row-cellprop-flip').hidden = true;   // a Tape turns its lines with Angle; a photo is not mirrored (O-166)
    const pad = ctrl('sel-cells') && ctrl('sel-cells').querySelector('.fvs-sel-padlabel'); if (pad) pad.hidden = true;
    const f = free[0][1], put = (k, v) => { ctrl('rg-cellprop-free-' + k).value = v; ctrl('v-cellprop-free-' + k).textContent = v; };
    put('rot', Math.round(((f.rotation || 0) + 540) % 360 - 180));
    put('x', +(f.free.x * 100).toFixed(1)); put('y', +(f.free.y * 100).toFixed(1)); put('w', +(f.free.w * 100).toFixed(1)); put('h', +(f.free.h * 100).toFixed(1));
  } else {   // rows syncCellProps does not set itself come back
    const lab = ctrl('sel-cells') && ctrl('sel-cells').querySelector('.fvs-sel-padlabel');
    if (lab) lab.hidden = false;
    ['cellprop-pad', 'row-cellprop-fit'].forEach(id => { const el = ctrl(id); if (el) el.hidden = false; });
  }
}
['x', 'y', 'w', 'h', 'rot'].forEach(k => ctrl('rg-cellprop-free-' + k).addEventListener('input', e => {
  const v = +e.target.value;
  ctrl('v-cellprop-free-' + k).textContent = v;
  selCells().forEach(([, c]) => { if (!c.free || c.locked) return; if (k === 'rot') c.rotation = v; else c.free[k] = v / 100; });
  renderSymbolCanvasOnly();
}));
// Add photo or SVG… (floatbar) and Replace photo or SVG… (the panel): one file input, the Photo engine's own reader
// (its limits and its messages); a new file goes on top as a free layer, a replacement keeps the layer's width.
let photoFor = 'add';
const photoLayers = () => selCells().filter(([, c]) => c.free && c.source === 'photo');
function photoArrived(id, img) {
  const a = (img.naturalWidth || 1) / (img.naturalHeight || 1);
  if (photoFor === 'replace') {
    const F = symbolFrame(getSymbolGrid());
    photoLayers().forEach(([, c]) => { if (c.locked) return; c.photoId = id; c.free.h = c.free.w * F.w / a / F.h; });
  } else {
    const i = addPhotoLayer(id, a);
    if (i < 0) return;
    state.symbolSelection = new Set([i]); state.selOpen = true; selectionTouched(i);
    Organica.notice('Added on top of the Symbol.', { kind: 'info' });
  }
  renderSymbol(); renderCellPropertiesPanel(); renderSelectionPanel();
}
ctrl('btn-symbol-add-photo').addEventListener('click', e => {
  if (!state.symbolGrid) { e.preventDefault(); return; }
  photoFor = 'add'; ctrl('file-symbol-photo').click();
});
ctrl('btn-sel-photo-replace').addEventListener('click', () => { photoFor = 'replace'; ctrl('file-symbol-photo').click(); });
ctrl('file-symbol-photo').addEventListener('change', e => { const f = e.target.files[0]; if (f) usePhotoFile(f, photoArrived); e.target.value = ''; });
const photoSet = patch => { photoLayers().forEach(([, c]) => { if (!c.locked) Object.assign(c, patch); }); renderSymbolCanvasOnly(); syncSelFree(); };
ctrl('seg-sel-photolook').addEventListener('click', e => { const b = e.target.closest('[data-look]'); if (b) photoSet({ photoLook: b.dataset.look }); });
ctrl('sel-sel-photoalg').addEventListener('change', e => photoSet({ photoAlg: e.target.value }));
[['rg-sel-photodot', 'photoDot'], ['rg-sel-photocontrast', 'photoContrast']].forEach(([id, k]) => ctrl(id).addEventListener('input', e => { ctrl('v' + id.slice(2)).textContent = e.target.value; photoSet({ [k]: +e.target.value }); }));
// Add tape (masking tape, Phase 3 — Dec 5, 2026) and its Tape group: the Element's Pattern rows, written on the selected
// Tape layers (the first one read, as the photo group does).
const tapeLayers = () => selCells().filter(([, c]) => c.free && c.source === 'tape');
const TAPE_HINT = {
  cut: 'Cuts its lines out of everything under it, down to the Paper.',
  cutout: 'Cuts its whole box out, down to the Paper; the lines keep what is under them.',
  ink: 'Draws its lines in an ink over everything under it.',
};
const tapeSet = patch => { tapeLayers().forEach(([, c]) => { if (!c.locked) c.tape = { ...(c.tape || {}), ...patch }; }); renderSymbolCanvasOnly(); syncSelFree(); };
ctrl('btn-symbol-add-tape').addEventListener('click', e => {
  if (!state.symbolGrid) { e.preventDefault(); return; }
  const i = addTapeLayer();
  if (i < 0) return;
  state.symbolSelection = new Set([i]); state.selOpen = true; selectionTouched(i);
  Organica.notice('Added on top of the Symbol.', { kind: 'info' });
  renderSymbol(); renderCellPropertiesPanel(); renderSelectionPanel();
});
ctrl('sel-sel-tape-pattern').addEventListener('change', e => tapeSet({ patType: e.target.value }));
ctrl('seg-sel-tape-mode').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && !b.disabled) tapeSet({ mode: b.dataset.mode, patCut: b.dataset.mode === 'cutout' }); });
ctrl('sel-sel-tape-ink').addEventListener('change', e => tapeSet({ ink: +e.target.value }));
[['patspacing', 'patSpacing'], ['patweight', 'patWeight'], ['patangle', 'patAngle'], ['patamp', 'patAmp'], ['patperiod', 'patPeriod'], ['patphase', 'patPhase'],
  ['patirreg', 'patIrreg'], ['patseed', 'patSeed'], ['patcx', 'patOx'], ['patcy', 'patOy']].forEach(([id, k]) => ctrl('rg-sel-tape-' + id).addEventListener('input', e => {
  ctrl('v-sel-tape-' + id).textContent = e.target.value; tapeSet({ [k]: +e.target.value });
}));
ctrl('btn-sel-detach').addEventListener('click', () => {
  const made = detachCells([...state.symbolSelection]);
  if (!made.length) return;
  state.symbolSelection = new Set(made); selectionTouched(made[made.length - 1]);
  Organica.notice(made.length === 1 ? 'Detached: now a free layer. Its cell is empty.' : `Detached: now ${made.length} free layers. Their cells are empty.`, { kind: 'info' });
  renderSymbol(); renderCellPropertiesPanel(); renderSelectionPanel();
});
ctrl('btn-sel-attach').addEventListener('click', () => {
  const r = attachFree([...state.symbolSelection]);
  if (!r.placed.length && !r.left) return;
  state.symbolSelection = new Set(r.placed); selectionTouched(r.placed.length ? r.placed[r.placed.length - 1] : null);
  Organica.notice(r.left ? `${r.placed.length} back on the grid; ${r.left} ${r.left === 1 ? 'stays a free layer' : 'stay free layers'}: no empty cell left.` : r.placed.length === 1 ? 'Back on the grid.' : 'Back on the grid, each in its own cell or the nearest empty one.', { kind: 'info' });
  renderSymbol(); renderCellPropertiesPanel(); renderSelectionPanel();
});
ctrl('btn-sel-forward').innerHTML = Organica.icons.get('bring-forward', { size: 'md' });
ctrl('btn-sel-backward').innerHTML = Organica.icons.get('send-backward', { size: 'md' });
ctrl('btn-sel-forward').addEventListener('click', () => selOrder(1));
ctrl('btn-sel-backward').addEventListener('click', () => selOrder(-1));
document.addEventListener('keydown', e => {   // ⌥↑ / ⌥↓ on the Symbol: Bring forward / Send backward (nothing while the button is off)
  if (state.activeTier !== 'symbol' || e.defaultPrevented || !e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
  const t = e.target;
  if (!state.symbolSelection.size || (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) || (t.closest && t.closest('.org-modal, #symbol-content-overlay'))) return;
  if (selOrder(e.key === 'ArrowUp' ? 1 : -1)) e.preventDefault();
});
document.addEventListener('keydown', e => {
  if (state.activeTier !== 'symbol' || e.defaultPrevented) return;
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  if (typing || (t.closest && t.closest('.org-modal, #symbol-content-overlay'))) return;
  if ((e.metaKey || e.ctrlKey) && (e.key === 'a' || e.key === 'A') && state.symbolCells.length) {   // ⌘A: every cell
    e.preventDefault();
    state.symbolSelection = new Set(state.symbolCells.map((_, i) => i)); selectionTouched(state.symbolCells.length - 1);
    renderSymbolCanvasOnly(); renderCellPropertiesPanel();
  } else if (e.key === 'Escape' && state.symbolSelection.size) {   // Esc: the panel closes, then the selection goes
    if (state.selOpen) { closeSelection(); const d = document.querySelector('#fvs-selbar [data-act="more"]'); if (d) d.focus({ preventScroll: true }); }
    else { state.symbolSelection.clear(); selectionTouched(null); renderSymbolCanvasOnly(); renderCellPropertiesPanel(); }
  }
});
ctrl('btn-sel-lock').addEventListener('click', () => {
  const lock = ctrl('btn-sel-lock').getAttribute('aria-pressed') !== 'true';
  applyToSelection({ locked: lock }); renderCellPropertiesPanel(); renderSelectionPanel();
});
ctrl('btn-sel-clear').addEventListener('click', () => {
  const z = current(); z.fill = state.selPick != null ? { empty: true } : null; z.rule = null;
  applyToSelection(cell => (cell.locked || cell.free ? {} : { source: 'empty', rotation: 0, flipH: false, flipV: false, scale: 1 }));   // the grid cells only: a free layer has Delete (O-161)
  applySelectionsNow(); renderSelectionPanel();
});
ctrl('btn-sel-save').addEventListener('click', async () => {
  if (!state.symbolSelection.size) return;
  const list = savedList(), def = 'Selection ' + (list.length + 1);
  const name = Organica.prompt ? await Organica.prompt({ title: 'Save selection', label: 'Name', value: def, ok: 'Save' }) : def;
  if (name == null) return;
  const d = state.selDraft || { fill: null, rule: null };
  list.push({ name: String(name).trim() || def, when: whenFromCells([...state.symbolSelection], ctxsNow()), fill: d.fill ? clone(d.fill) : null, rule: d.rule ? clone(d.rule) : null, off: false });
  state.selPick = list.length - 1; state.selDraft = null;
  applySelectionsNow();
  renderSelectionPanel();
});
// Save as asset (Oct 28, 2026): the selected cells as a pattern — the Library rail's Assets and the Library
ctrl('btn-sel-asset').addEventListener('click', async () => {
  if (!state.symbolSelection.size) return;
  const all = ASSET_LIBRARY.read(), def = 'Asset ' + (Object.keys(all).length + 1);
  let name = Organica.prompt ? await Organica.prompt({ title: 'Save as asset', label: 'Name', value: def, ok: 'Save' }) : def;
  if (name == null) return;
  name = String(name).trim() || def;
  const e = buildAssetEntry([...state.symbolSelection]); if (!e) return;
  all[name] = e; ASSET_LIBRARY.write(all);
  if (hooks.renderLibraryRail) hooks.renderLibraryRail();
  if (hooks.renderLibview) hooks.renderLibview();
});
ctrl('btn-sel-rename').addEventListener('click', async () => {
  const z = state.selPick != null && savedList()[state.selPick]; if (!z) return;
  const name = await Organica.prompt({ title: 'Rename selection', label: 'Name', value: z.name, ok: 'Rename' });
  if (name == null) return;
  z.name = String(name).trim() || z.name; renderSelectionPanel(); renderSymbolCanvasOnly();
});
// Delete free layer (armed — O-159): the selected free layers go, the locked ones stay; the selection ends with them
ctrl('btn-sel-delete-free').addEventListener('click', () => {
  const gone = selCells().filter(([, c]) => c.free && !c.locked);
  if (!gone.length) return;
  gone.forEach(([, c]) => { c.source = 'empty'; });
  pruneEmptyFree();
  state.symbolSelection.clear(); selectionTouched(null);
  renderSymbolCanvasOnly(); renderCellPropertiesPanel();
});
ctrl('btn-sel-delete').addEventListener('click', () => {   // armed: the saved selection goes, what its cells hold stays
  if (state.selPick == null) return;
  savedList().splice(state.selPick, 1);
  state.selPick = null; state.selDraft = null;
  renderSymbol(); renderSelectionPanel();
});
ctrl('sel-items').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const items = itemsOf(current()).slice(), k = +b.dataset.k;
  if (b.dataset.act === 'del') items.splice(k, 1);
  else if (b.dataset.act === 'up' && k > 0) [items[k - 1], items[k]] = [items[k], items[k - 1]];
  setItems(items);
  if (!items.length) { applyToSelection(cell => (cell.locked ? {} : { source: 'empty' })); applySelectionsNow(); }
});
ctrl('sel-arrange').addEventListener('click', e => {
  const b = e.target.closest('[data-arr]'); if (!b) return;
  const a = current().fill && current().fill.arrange; if (!a) return;
  const s = specOf(b.dataset.arr);
  a.rule = s.rule; if (s.walk) a.walk = s.walk; if (a.rule === 'random') a.seed = newSeed();
  hoverRule = null;
  applySelectionsNow(); renderSelectionPanel();
});
const hoverTile = key => { if (hoverRule === key) return; hoverRule = key; renderSymbolCanvasOnly(); };
ctrl('sel-arrange').addEventListener('mouseover', e => { const b = e.target.closest('[data-arr]'); if (b) hoverTile(b.dataset.arr); });
ctrl('sel-arrange').addEventListener('focusin', e => { const b = e.target.closest('[data-arr]'); if (b) hoverTile(b.dataset.arr); });
['mouseleave', 'focusout'].forEach(t => ctrl('sel-arrange').addEventListener(t, () => hoverTile(null)));
ctrl('sel-seq').addEventListener('click', e => {
  const b = e.target.closest('[data-seq]'); if (!b) return;
  const a = current().fill && current().fill.arrange; if (!a || !SEL_SEQS.hasOwnProperty(b.dataset.seq)) return;
  a.seq = b.dataset.seq; applySelectionsNow(); renderSelectionPanel();
});
ctrl('sel-sel-rule').addEventListener('change', () => {
  const z = current(), v = ctrl('sel-sel-rule').value;
  if (!v) z.rule = null;
  else if (v.startsWith('photo|')) { pickPhoto(v.slice(6)); return; }
  else if (v.startsWith('rule|')) { ctrl('sel-symbol-rule').value = v.slice(5); syncSymbolRuleUI(); z.rule = { symbolRule: readRule() }; }
  else { const k = v.indexOf('|'); z.rule = { follow: { id: v.slice(0, k), params: JSON.parse(v.slice(k + 1)), seed: newSeed() } }; }
  applySelectionsNow(); renderSelectionPanel();
});
ctrl('sel-seq').innerHTML = Object.keys(SEL_SEQS).map(k => `<button type="button" class="seg-btn" data-seq="${k}" aria-pressed="false">${SEQ_LABEL[k]}</button>`).join('');
ctrl('symbol-rule-block').querySelectorAll('#btn-rule-choose-content, #btn-symbol-apply-rule, #btn-symbol-clear-rule, .org-panel__hint').forEach(el => el.classList.add('fvs-sel-hide'));
ctrl('sel-symbol-rule').closest('.ctrl-row').classList.add('fvs-sel-hide');   // the section's own Rule select picks it (Diego, Oct 28: "ci sono due dropdown rule")
// Transform · Cells: the Cell properties rows this section keeps (Diego, Oct 28, 2026) moved in from their block
['note-cellprop-turn', 'row-cellprop-rotation', 'row-cellprop-flip', 'row-cellprop-scale', 'row-cellprop-fixedsize', 'row-cellprop-overflow'].forEach(id => { const el = ctrl(id); if (el) ctrl('sel-transform').appendChild(el); });
['row-cellprop-span', 'note-cellprop-span-cut'].forEach(id => { const el = ctrl(id); if (el) ctrl('sel-cells').appendChild(el); });
{ const pad = ctrl('cellprop-pad'); if (pad) { const lab = pad.previousElementSibling; if (lab && lab.classList.contains('sub-label')) { lab.classList.remove('sub-label'); lab.className = 'ctrl-label fvs-sel-padlabel'; ctrl('sel-cells').appendChild(lab); } ctrl('sel-cells').appendChild(pad); } }
[['btn-sel-lock', 'lock'], ['btn-sel-detach', 'detach'], ['btn-sel-attach', 'attach'], ['btn-sel-save', 'bookmark'], ['btn-sel-rename', 'pencil'], ['btn-sel-asset', 'fvs-asset-add'], ['btn-sel-clear', 'eraser'], ['btn-sel-delete-free', 'trash'], ['btn-sel-delete', 'trash']].forEach(([id, ic]) => { ctrl(id).innerHTML = Organica.icons.get(ic, { size: 'md' }); });
// ── Selection as icons (Diego, Dec 1, 2026 — design-system CONSULT) ──
// Cells on top; Rotation · Flip · front / back on one wrapping line; Scale with its icon. The rows keep their ids and their
// selects (the stores the panel's handlers already read and write): each select is hidden and driven by its icons, so Compose
// (the same template, prefix fgc-) and the tests that set the selects are untouched.
const iconBtn = (icon, label, extra = '') => `<button type="button" class="org-btn org-btn--icon org-btn--ghost" data-icon-slot aria-label="${label}"${extra}>${Organica.icons.get(icon, { size: 'md' })}</button>`;
const segOf = (label, items) => `<div class="seg-ctrl fvs-sel-iconseg" role="group" aria-label="${label}">` + items.map(([v, icon, name]) => `<button type="button" class="seg-btn" data-icon-slot data-v="${v}" aria-pressed="false" aria-label="${name}">${Organica.icons.get(icon, { size: 'md' })}</button>`).join('') + '</div>';
const hideLabelAndSelect = row => { if (!row) return; row.querySelectorAll(':scope > .ctrl-label, :scope > select').forEach(el => el.classList.add('fvs-sel-store')); };
const pick = (sel, v) => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); };
{ // Cells
  const row = ctrl('row-cellprop-span');
  if (row) {
    ctrl('sel-span-top').append(row, ...(ctrl('note-cellprop-span-cut') ? [ctrl('note-cellprop-span-cut')] : []));
    hideLabelAndSelect(row);
    row.insertAdjacentHTML('beforeend', segOf('Cells', [['one', 'fvs-span-one', 'Cells: One cell'], ['fit', 'fvs-span-fit', 'Cells: In proportion'], ['all', 'fvs-span-all', 'Cells: Its grid size']]));
    row.querySelector('.fvs-sel-iconseg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { pick(ctrl('sel-cellprop-span'), b.dataset.v); syncSelTransformIcons(); } });
  }
}
// the grid's turn step: 60° on a hexagon or triangle lattice, 90° otherwise
const rotStep = () => { const g = getSymbolGrid(), c = g && g.cells && g.cells[0]; return c && c.points && (c.points.length === 6 || c.points.length === 3) ? 60 : 90; };
{ // Rotation · Flip · front / back
  const host = ctrl('sel-transform-icons'), rot = ctrl('row-cellprop-rotation'), flip = ctrl('row-cellprop-flip');
  if (rot) {
    host.appendChild(rot); hideLabelAndSelect(rot);
    rot.insertAdjacentHTML('beforeend', `<div class="fvs-sel-iconrow" role="group" aria-label="Rotation">${iconBtn('rotate-left', 'Rotate counter-clockwise', ' data-d="-1"')}<output class="fvs-sel-rotval" id="v-sel-rot"></output>${iconBtn('rotate-right', 'Rotate clockwise', ' data-d="1"')}</div>`);
    rot.addEventListener('click', e => {   // each cell one step from its own angle (Q-a)
      const b = e.target.closest('[data-d]'); if (!b) return;
      const st = rotStep() * +b.dataset.d;
      applyToSelection(c => (c.locked || c.free ? {} : { rotation: snapPose(((((c.rotation || 0) + st) % 360) + 360) % 360) }));   // a free layer turns on its own row
      renderCellPropertiesPanel(); syncSelTransformIcons();
    });
  }
  if (flip) {
    host.appendChild(flip); hideLabelAndSelect(flip);
    flip.insertAdjacentHTML('beforeend', segOf('Flip', [['h', 'mirror', 'Flip horizontal'], ['v', 'mirror-vertical', 'Flip vertical']]));
    flip.querySelector('.fvs-sel-iconseg').addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true', k = b.dataset.v === 'h' ? 'flipH' : 'flipV';
      applyToSelection(c => (c.locked ? {} : { [k]: on }));
      renderCellPropertiesPanel(); syncSelTransformIcons();
    });
  }
  host.appendChild(ctrl('row-sel-order')); host.appendChild(ctrl('sel-order-hint'));
  if (ctrl('note-cellprop-turn')) { ctrl('note-cellprop-turn').textContent = 'To rotate or flip this Component, pick One cell in Cells above.'; ctrl('sel-span-top').appendChild(ctrl('note-cellprop-turn')); }   // here Cells is at the top
  const scale = ctrl('row-cellprop-scale'), lab = scale && scale.querySelector(':scope > .ctrl-label');
  if (lab) { lab.textContent = ''; lab.classList.add('fvs-sel-rowicon'); lab.innerHTML = Organica.icons.get('scale', { size: 'md' }); lab.setAttribute('aria-hidden', 'true'); }
  if (scale && ctrl('rg-cellprop-scale')) ctrl('rg-cellprop-scale').setAttribute('aria-label', 'Scale');
}
function syncSelTransformIcons() {
  const span = ctrl('sel-cellprop-span'), flipV = ctrl('sel-cellprop-flip') ? ctrl('sel-cellprop-flip').value : 'none', rot = ctrl('sel-cellprop-rot');
  document.querySelectorAll('#row-cellprop-span .fvs-sel-iconseg [data-v]').forEach(b => { const on = !!span && b.dataset.v === span.value; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll('#row-cellprop-flip .fvs-sel-iconseg [data-v]').forEach(b => { const on = flipV === 'hv' || flipV === b.dataset.v; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  const st = rotStep();
  document.querySelectorAll('#row-cellprop-rotation [data-d]').forEach(b => b.setAttribute('aria-label', `Rotate ${st}° ${b.dataset.d < 0 ? 'counter-clockwise' : 'clockwise'}`));
  if (ctrl('v-sel-rot') && rot) ctrl('v-sel-rot').textContent = (rot.selectedOptions[0] ? rot.selectedOptions[0].textContent : (rot.value || 0) + '°');
}

// ── The selection bar (Dec 6, 2026 — Diego: the pill was hidden by other sheets and hard to read; mockup
// explorations/selection-bar/, design-system CONSULT, O-151…O-157 "Yes, all recommended") ───────────────────────────
// One floatbar right above what is picked (below when there is no room), at screen size and above every sheet: what
// is selected (its kind) · a few actions of that kind · More (the Selection section, at the top of the panel). It is
// made once, a child of <body> (the board is transformed: a fixed bar inside it would follow its transform) and updated
// in place, so a press keeps its focus. Every button runs the panel's own control: one behaviour, two places.
const selBar = document.createElement('div');
selBar.className = 'org-floatbar fvs-selbar';
selBar.id = 'fvs-selbar';
selBar.setAttribute('role', 'toolbar');
selBar.hidden = true;
document.body.appendChild(selBar);
let selBarSig = '', selBarRaf = 0;
const KIND_ICON = { cells: 'select-range', tape: 'role-pattern', seed: 'node-element', component: 'node-component' };
// the kind of what is picked: cells (any grid cell in it), or one free layer by its source, or several free layers
function selKind() {
  if (!allFreeSelected()) return 'cells';
  if (state.symbolSelection.size > 1) return 'layers';
  const c = state.symbolCells[[...state.symbolSelection][0]];
  return c.source === 'tape' ? 'tape' : c.source === 'photo' ? 'photo' : c.source === 'component' ? 'component' : 'seed';
}
const barBtn = (act, label, { icon, word, extra = '' } = {}) =>
  `<button type="button" class="org-floatbar__btn${word ? ' org-floatbar__btn--wide' : ''}" data-act="${act}" aria-label="${esc(label)}"${extra}>`
  + (icon ? Organica.icons.get(icon) : '') + (word ? `<span class="org-floatbar__label">${esc(word)}</span>` : '') + '</button>';
const ORDER_BTNS = barBtn('forward', 'Bring forward', { icon: 'bring-forward', extra: ' aria-keyshortcuts="Alt+ArrowUp"' })
  + barBtn('backward', 'Send backward', { icon: 'send-backward', extra: ' aria-keyshortcuts="Alt+ArrowDown"' });
function selBarGroups(kind) {
  const g = (label, html) => `<span class="org-floatbar__group" role="group" aria-label="${label}">${html}</span><span class="org-floatbar__sep" aria-hidden="true"></span>`;
  if (kind === 'cells') return g('Content', barBtn('content', 'Content', { icon: 'library', word: 'Content' }) + barBtn('arrange', 'Arrange', { word: 'Arrange' }))
    + g('Cells', barBtn('rotate', 'Rotate', { icon: 'rotate-right', word: 'Rotate' }) + barBtn('lock', 'Lock cells', { icon: 'lock', word: 'Lock' }));
  if (kind === 'tape') return g('Tape mode', ['Cut', 'Cut out', 'Ink'].map((w, i) => barBtn('mode', w, { word: w, extra: ` data-mode="${['cut', 'cutout', 'ink'][i]}"` })).join(''))
    + g('Order', ORDER_BTNS);
  if (kind === 'photo') return g('Order', ORDER_BTNS);
  return g('Order', ORDER_BTNS + barBtn('attach', 'Back to the grid', { icon: 'attach' }));
}
// the bar's content for what is picked now (rebuilt only when the kind or the name changes)
export function syncSelBar() {
  const show = state.activeTier === 'symbol' && state.symbolSelection.size > 0 && !rt.symbolEdit
    && !document.body.classList.contains('fvs-libview-open') && !(ctrl('symbol-frame') && ctrl('symbol-frame').classList.contains('is-cell-editing'));
  if (!show) { selBar.hidden = true; selBarSig = ''; return; }
  const kind = selKind(), n = state.symbolSelection.size;
  const word = state.selPick != null && savedList()[state.selPick] ? (savedList()[state.selPick].name || 'Selection ' + (state.selPick + 1)) : selectionWord(n);
  const sig = kind + '|' + word;
  if (sig !== selBarSig) {
    selBarSig = sig;
    const icon = KIND_ICON[kind === 'cells' ? 'cells' : kind];
    selBar.setAttribute('aria-label', 'Selection: ' + word);
    const ind = selBar.querySelector(':scope > .org-floatbar__ind');   // the floatbar pill's indicator is made once per bar: keep it
    selBar.innerHTML = `<span class="fvs-selbar__who" aria-hidden="true">${icon ? Organica.icons.get(icon) : ''}<span>${esc(word)}</span></span><span class="org-floatbar__sep" aria-hidden="true"></span>`
      + selBarGroups(kind)
      + `<button type="button" class="org-floatbar__btn org-floatbar__btn--wide" data-act="more" aria-controls="sym-selection-section" aria-label="More"><span class="org-floatbar__label">More</span></button>`;
    if (ind) selBar.prepend(ind);
  }
  // the states, read from the panel's own controls (renderSelectionPanel keeps them current, open or closed)
  const q = a => selBar.querySelector(`[data-act="${a}"]`), off = (b, no) => { if (b) b.setAttribute('aria-disabled', String(!!no)); };
  const more = q('more'); more.setAttribute('aria-expanded', String(!!state.selOpen));
  const lock = q('lock');
  if (lock) { const on = ctrl('btn-sel-lock').getAttribute('aria-pressed') === 'true'; lock.setAttribute('aria-pressed', String(on)); lock.firstElementChild.outerHTML = Organica.icons.get(on ? 'lock-filled' : 'lock'); }
  const rot = q('rotate'), rotSrc = document.querySelector('#row-cellprop-rotation [data-d="1"]');
  if (rot) { off(rot, !rotSrc || rotSrc.disabled); if (rotSrc) rot.setAttribute('aria-label', rotSrc.getAttribute('aria-label') || 'Rotate'); }
  off(q('arrange'), itemsOf(current()).length < 2);
  off(q('forward'), ctrl('btn-sel-forward').disabled); off(q('backward'), ctrl('btn-sel-backward').disabled);
  off(q('attach'), ctrl('btn-sel-attach').disabled);
  if (q('attach')) q('attach').hidden = ctrl('btn-sel-attach').hidden;   // never a dead button: a Tape, a photo stay free
  selBar.querySelectorAll('[data-mode]').forEach(b => {
    const src = ctrl('seg-sel-tape-mode').querySelector(`[data-mode="${b.dataset.mode}"]`);
    b.setAttribute('aria-pressed', src ? src.getAttribute('aria-pressed') : 'false'); off(b, !src || src.disabled);
  });
  selBar.hidden = false;
  placeSelBar();
}
// where it goes: above the selection's box on screen (below when there is no room), clear of the step bar, the rail, the
// panel and the bottom floatbar; hidden while the selection is out of view. Throttled to a frame (pan / zoom call it).
export function placeSelBar() {
  if (selBar.hidden) return;
  cancelAnimationFrame(selBarRaf);
  selBarRaf = requestAnimationFrame(() => {
    const frame = ctrl('symbol-frame'), wrap = ctrl('canvas-wrap'); if (!frame || !wrap) return;
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    state.symbolSelection.forEach(i => frame.querySelectorAll(`[data-cell-index="${i}"]`).forEach(el => { const R = el.getBoundingClientRect(); if (!R.width && !R.height) return; l = Math.min(l, R.left); t = Math.min(t, R.top); r = Math.max(r, R.right); b = Math.max(b, R.bottom); }));
    const handle = document.getElementById('sym-free-handle');
    if (handle) handle.querySelectorAll('*').forEach(el => { const R = el.getBoundingClientRect(); if (!R.width && !R.height) return; l = Math.min(l, R.left); t = Math.min(t, R.top); r = Math.max(r, R.right); b = Math.max(b, R.bottom); });
    const W = wrap.getBoundingClientRect();
    if (!isFinite(l) || r < W.left || l > W.right || b < W.top || t > W.bottom) { selBar.style.visibility = 'hidden'; return; }
    selBar.style.visibility = '';
    const tok = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0;
    const gap = tok('--space-3') || 12, turn = handle ? tok('--space-6') || 24 : 0;   // a free layer's turn zone lies outside its corners
    const step = ctrl('fvs-stepbar'), rail = ctrl('fvs-rail-panel'), panel = ctrl('panel');
    const bottomBar = [...document.querySelectorAll('.org-floatbar:not(.org-floatbar--top):not(.fvs-selbar)')].find(x => x.offsetParent);
    const bot0 = (bottomBar ? bottomBar.getBoundingClientRect().top : W.bottom) - gap;
    const left0 = (rail && rail.dataset.open === 'true' && rail.offsetParent ? rail.getBoundingClientRect().right : W.left) + gap;
    const right0 = (panel ? panel.getBoundingClientRect().left : W.right) - gap;
    const w = selBar.offsetWidth, h = selBar.offsetHeight;
    const x = Math.max(left0 + w / 2, Math.min(right0 - w / 2, (l + r) / 2));
    // the Steps bar (top left) is in the way only where it is: a bar beside it may go up to the board's top
    const S = step && step.offsetParent ? step.getBoundingClientRect() : null;
    const top0 = Math.max(W.top, S && S.right + gap > x - w / 2 ? S.bottom : W.top) + gap;
    let y = t - turn - gap - h, below = false;
    if (y < top0) { y = b + turn + gap; below = true; }
    if (y + h > bot0) { y = Math.max(top0, Math.min(t + gap, bot0 - h)); below = y < top0 + h; }
    selBar.classList.toggle('org-floatbar--top', below);   // tooltips open downward
    selBar.style.left = Math.round(x) + 'px'; selBar.style.top = Math.round(y) + 'px';
  });
}
window.addEventListener('resize', placeSelBar);
selBar.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
  const press = id => { const el = ctrl(id); if (el && !el.disabled) el.click(); };
  switch (b.dataset.act) {
    case 'more': if (state.selOpen) closeSelection(); else { openSelection(); showFreeControls(); } break;
    case 'content': if (ctrl('fvs-rail-panel').dataset.open !== 'true') ctrl('btn-rail').click(); break;   // content comes from the Library rail (O-153)
    case 'arrange': if (!state.selOpen) openSelection(); { const a = ctrl('sel-arrange-block'); if (a && !a.hidden) a.scrollIntoView({ block: 'start' }); } break;
    case 'rotate': { const r = document.querySelector('#row-cellprop-rotation [data-d="1"]'); if (r && !r.disabled) r.click(); } break;
    case 'lock': press('btn-sel-lock'); break;
    case 'forward': press('btn-sel-forward'); break;
    case 'backward': press('btn-sel-backward'); break;
    case 'attach': press('btn-sel-attach'); break;
    case 'mode': { const m = ctrl('seg-sel-tape-mode').querySelector(`[data-mode="${b.dataset.mode}"]`); if (m && !m.disabled) m.click(); } break;
  }
  syncSelBar();
});
