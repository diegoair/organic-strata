// Flexible Visual System · 18-step-boards — the Element, Component and Symbol boards (Oct 2026; from the prototype
// fvs/_proto-board/, Oct 10–11). The board itself is 16-board.js; the markup is the tier views' own (fvs/index.html).
//   · Element: several Elements in a column, each its name + Views + sheet (one group); the one being edited is the live
//     panel, the others are drawn from their snapshot; New element, Clear board, the single view.
//   · Component: the gallery as one area; double-click a candidate = Component Edit in its single view, its cells with
//     Symbol's grammar (marquee, a second click = Choose content, a rail Element dropped on them, Delete).
//   · Symbol: the Symbol sheets (Suggest's Variations sheet removed Oct 29, 2026 — to move to the Figure later).
// The FVS files call in through hooks (boardElementDrawn, boardGalleryDrawn, boardComponentEdit, boardTierShown).
// An ES module of fvs/js/main.js — docs/FVS.md §11, §13.
import { rt } from './rt.js';
import {
  DEFAULT_COLOR_RULE, NEW_COLOR_RULE, live, pv, state, inkShadesSnapshot
} from './engine/00-core.js';
import {
  SEED_ICONS, SYMBOL_SEED_DEFAULTS, seedForSnapshot
} from './engine/02-seed-ui.js';
import {
  ELEMENT_LIB, applyCellOrder, buildComponentItems, cellOrderState, getElementAppearance, orientedElementTile, planCellOrder, savedElementBySig, tileSig, withAppearance
} from './engine/04-appearance.js';
import {
  buildSeedPreviewSVG, cropSvgToBox, seedPreviewStates, sheetScaleOf
} from './engine/05-render-component.js';
import {
  buildPalette, ctrl, syncColorRuleUI
} from './00-core.js';
import {
  componentThumbMarkup, renderGallery, renderSeedPreview, setElementView, galleryCols
} from './05-render-component.js';
import {
  ceSnapshot, editCellShape, enterComponentEditMode, exitComponentEditMode, populateComponentStarterGallery,
  pushUndoEntry, componentUndoTop, undoComponents, renderComponentEditCanvas, selectComponentEditCell, starterComponents, syncGenerateButton, generate, generateBlock,
  applyGenPanel, genPanelFromSig, genPanelValues
} from './06-component-ui.js';
import {
  applyElementSnapshot, layersChanged, selectLayer, setPartEdit
} from './07-library.js';
import { cellAspectOf, cellShapeOf, frameDims, syncPartLayers } from './engine/01-geometry.js';
import { GALLERY_THUMB, fitThumbBox, getGrid, gridOf, ruleLabel } from './engine/03-rules.js';
import { componentCaption } from './engine/06-component-ui.js';
import { hexKey, syncActiveLayer } from './engine/07-library.js';
import {
  applyRuleState, bindCellProps, cellPropsHTML, openCellContentOverlay, renderSymbol, renderTrackLabelsOverlay,
  syncCellProps, syncContentFilter, saveSymbolAs
} from './11-symbol-ui.js';
import { ANCHOR_POSITIONS, SYMBOL_LIBRARY, buildSymbolLibraryEntry, symbolEntryThumbSVG } from './engine/11-symbol-ui.js';
import { emptySymbolCell, symbolCanvasOf, withPlacementDefaults } from './engine/08-symbol-grid.js';
import { applySymbolCanvasToUI, guardOff, setOff, syncOverlapSection } from './08-symbol-grid.js';
import { renderSuggestGallery, renderSymbolPool } from './10-suggest.js';
import { showGroundControls } from './04-appearance.js';
import {
  fvsIsTypingTarget, galleryZoomTo, onAppearanceChange, setPaperUI, setTier, syncFigureTab
} from './12-shell.js';
import {
  railNotice, setRailTarget
} from './15-export-library-view.js';
import {
  addSheet, boardTierShown, cellEditor, drawRings, isPanKey, makeBoard, placeSheet, removeSheet, selectSheets, setSingle, sheetBox,
  shapeInRect
} from './16-board.js';
import { fhCanUndo } from './02-seed-ui.js';
import { cellColourCanUndo, cellColourUndo } from './11-symbol-edit.js';
import { hooks, provide } from './hooks.js';
import { elementUses, projectStore, saveThumb, symbolUses, touchProject } from './project.js';
// Names earlier files reach at run time (hooks.*) — live getters.
provide({
  boardElementDrawn: () => elementDrawn, boardGalleryDrawn: () => galleryDrawn,
  boardComponentEdit: () => componentEdit, boardTierShown: () => boardTierShown,
  boardSymbolDrawn: () => symbolDrawn,
  boardActivateElement: () => boardActivate, boardOpenFromLibrary: () => openFromLibrary, boardRestoreGalleries: () => restoreGalleries,
  syncCeCellProps: () => syncCeCellProps, symbolPaletteSwap: () => symbolPaletteSwap, syncSymbolPaletteHint: () => syncSymbolPaletteHint,
  elementSheetResized: () => sheetResized, symbolFromVariation: () => symbolFromVariation, boardSymbols: () => boardSymbols,
  openSymbolDraft: () => openSymbolDraft, boardActivateSymbol: () => boardActivateSymbol, syncBoardUndo: () => syncBoardUndo
});
let syncBoardUndo = () => {};   // the Element step's one Undo: enabled while either stack has a step (06-component-ui.js asks)

const escAttr = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const el = (tag, cls, attrs) => { const n = document.createElement(tag); if (cls) n.className = cls; if (attrs) Object.assign(n, attrs); return n; };
const clone = o => JSON.parse(JSON.stringify(o));
const overlayOpen = () => !ctrl('symbol-content-overlay').hidden;   // as 12-shell.js reads it
let elementDrawn = () => {}, galleryDrawn = () => {}, componentEdit = () => {};
let sheetResized = () => {};
let rebaseSymbolEdits = () => {};   // the Symbol board's undo baseline, taken again when the Symbol step is entered
let symbolFromVariation = () => {};
let openSymbolDraft = () => null, boardActivateSymbol = () => false, dropSymbolDraft = () => {};   // a Figure's variation opened on the Symbol step (Oct 30, 2026)
let boardSymbols = () => [];   // the Symbol board's Symbols as kept ({id, name, work}) — the Figure step's sync reads them   // a variation as a new Symbol under the lowest (the Symbol board)
let boardPushUndo = () => {}, openFromLibrary = () => {}, symbolDrawn = () => {}, boardActivate = () => {}, restoreGalleries = () => {}, elementBoard = null, elementSaveNow = () => {};

// Each Element keeps its own Generated components (O-67 d, Diego, Oct 11, 2026): `gallery` on the Element = the
// live state.components / selectedId / selectionExplicit / componentAutoGenerated / Signature of the edited one.
// Everything downstream (Generate, Component Edit, colourways, save, export, Figure) reads the live state unchanged.
// An Element without one gets the starter set when the Component step shows it (today's behaviour, Diego: b).
const liveGallery = () => clone({ panel: genPanelValues(), components: state.components, selectedId: state.selectedId, explicit: state.selectionExplicit, auto: state.componentAutoGenerated, sig: state.componentAutoGenSignature, gsig: state.componentGenSig, ...(state.componentClip ? { clip: true } : {}) });
function applyGallery(g) {
  // this Element's own Grid and Rule first: as its last Generate had them (its signature — what made its Components),
  // else the panel kept with it (an Element never generated) — Oct 27, 2026: a panel saved over the shared one could say
  // Random over Pinwheel Components
  const own = g && (genPanelFromSig(g.gsig) || g.panel);
  if (own) applyGenPanel(own);
  if (g && g.components) {
    state.components = clone(g.components); state.selectedId = g.selectedId; state.selectionExplicit = !!g.explicit;
    state.componentAutoGenerated = g.auto; state.componentAutoGenSignature = g.sig; state.componentGenSig = g.gsig == null ? null : g.gsig;
    state.componentClip = !!g.clip;
  } else {
    state.componentClip = false;
    state.components = []; state.selectedId = null; state.selectionExplicit = false;
    state.componentAutoGenerated = null; state.componentAutoGenSignature = null; state.componentGenSig = null;
  }
  const cc = document.getElementById('chk-component-clip'); if (cc) cc.checked = state.componentClip;
  if (state.activeTier === 'element' && !state.components.length && state.componentAutoGenerated !== false) populateComponentStarterGallery();
  syncGenerateButton();   // this Element's own last run is the reference for the Generate dot
}

// Each Element keeps its own Palette (O-67 c, Diego, Oct 11, 2026): inks + Colour by + Paper colour, on the Element as
// `palette`. The live state.colors / colorRule / paperColor IS the edited Element's — everything downstream reads it.
// A new Element (and the one Clear board leaves) starts black on white (O-68 a, b); the other Elements' Palettes are
// offered in the Palette's "Pick from a palette" menu (opts.palettes, 00-core.js buildPalette).
const DEFAULT_PALETTE = { colors: ['#000000'], colorRule: { ...DEFAULT_COLOR_RULE }, paperColor: '#ffffff' };   // an Element saved with no Palette
const NEW_PALETTE = { ...DEFAULT_PALETTE, colorRule: { ...NEW_COLOR_RULE }, paperColor: 'none' };   // a new Element's (Element's colours, Oct 15, 2026; a transparent Paper, Diego, Dec 2, 2026)
// + `shades` (hex → an Organica.shading definition) when the Palette carries a TuneSutra palette's shading (Nov 20, 2026);
// absent otherwise, so a flat Palette saves and compares exactly as before.
const livePalette = () => { const sh = inkShadesSnapshot(); return clone({ colors: state.colors, colorRule: state.colorRule, paperColor: state.paperColor, ...(sh ? { shades: sh } : {}) }); };
function applyPalette(p) {
  p = p || DEFAULT_PALETTE;
  state.colors = p.colors.map(hexKey);
  state.inkShades = p.shades ? clone(p.shades) : {};
  state.colorRule = { ...DEFAULT_COLOR_RULE, ...(p.colorRule || {}) };
  syncColorRuleUI(); buildPalette();
  setPaperUI(p.paperColor);
}
// The Symbol's own Palette (Oct 26, 2026 — Diego: a Paper changed on the Symbol step changed the Element and its
// Components): inks + Colour by + Paper + Paper texture. The Symbol follows the edited Element's Palette until its own is
// changed on the Symbol step; from then on it keeps its own (state.symbolPalette.own). The panel works on one Palette
// at a time, so changing step swaps it: entering the Symbol the edited Element's goes back on its Element (the board's
// snap()) and the Symbol's comes in; leaving it, the Symbol's is kept — marked own if it differs from what it came in
// with — and the edited Element's comes back. While on the Symbol step snap() writes nothing into the Element (idle()).
const livePaletteWithGround = () => ({ ...livePalette(), ground: clone(getElementAppearance().ground || null) });
const paletteKey = p => JSON.stringify([p.colors, p.colorRule, p.paperColor, p.ground || null, ...(p.shades ? [p.shades] : [])]);
let symbolPaletteIn = null;   // the Palette the Symbol came in with this visit
// "Palette · Symbol’s own" only while it is: changed on the Symbol step (now, or on an earlier visit)
function syncSymbolPaletteHint() {
  const own = state.activeTier === 'symbol' && ((state.symbolPalette && state.symbolPalette.own) || (symbolPaletteIn != null && paletteKey(livePaletteWithGround()) !== symbolPaletteIn));
  ctrl('palette-symbol-hint').hidden = !own;
}
// A new Symbol starts with its contents in the Symbol's Palette (Diego, Dec 2, 2026 — O-118 changed: Keep own colours off
// by default): a Symbol made from now on carries `slotDefault`, and the Palette it follows (the edited Element's, until
// changed on the Symbol step) takes `contents: 'slot'`. Symbols saved before keep what they drew.
const slotPalette = (p, on) => (on && p ? { ...p, colorRule: { ...DEFAULT_COLOR_RULE, ...(p.colorRule || {}), contents: 'slot' } } : p);
function symbolPaletteSwap(from, to) {
  if (from === to || (from !== 'symbol' && to !== 'symbol')) return;
  if (to === 'symbol') {
    if (typeof elementSaveNow === 'function') elementSaveNow();   // the Element's Palette goes back on it first
    const own = state.symbolPalette && state.symbolPalette.own;
    const p = own ? state.symbolPalette : slotPalette({ ...livePaletteWithGround(), own: false }, state.symbolSlotDefault);   // not changed here yet: the Element's, as it is now
    symbolPaletteIn = paletteKey(p);
    applyPalette(p);
    showGroundControls(p.ground || null);
    rebaseSymbolEdits();
  } else {
    dropSymbolDraft();   // a variation opened here and never changed: it goes (a Symbol is born at its first edit)
    const now = livePaletteWithGround(), was = state.symbolPalette;
    state.symbolPalette = { ...now, own: !!(was && was.own) || paletteKey(now) !== symbolPaletteIn };
    const e = state.elements.find(x => x.id === state.activeElement);
    applyPalette(e && e.palette);
    showGroundControls(e && e.app ? e.app.ground || null : null);
  }
  onAppearanceChange();
}
function withPalette(p, fn) {
  p = p || DEFAULT_PALETTE;
  const prev = { colors: state.colors, colorRule: state.colorRule, paperColor: state.paperColor, inkShades: state.inkShades };
  state.colors = p.colors.map(hexKey); state.colorRule = { ...DEFAULT_COLOR_RULE, ...(p.colorRule || {}) }; state.paperColor = p.paperColor; state.inkShades = p.shades || {};
  try { return fn(); } finally { Object.assign(state, prev); }
}

// ── The Element list: the user's work, in their account (Organica.store, signed out = this browser's cache) ────────
// One row per Element ({name, custom, seed, app, n = its place}) + the row 'board' ({active}).
// Per Project since Nov 26, 2026: 'fvs-elements@<pid>', in memory + IndexedDB + the account (project.js).
export const ELEMENTS = projectStore('fvs-elements');
const BOARD_ROW = 'board';
const LEGACY_ITEMS = 'organica.fvs.proto.board.element.items';   // the prototype's list (Oct 2026) — read forward once, left in place
function readElements() {
  const obj = ELEMENTS.read() || {};
  // an Element without a shape (left by a half-done add) is dropped, never allowed to stop the whole board
  let items = Object.entries(obj).filter(([k, v]) => k !== BOARD_ROW && v && v.seed && v.seed.type)
    .map(([id, v]) => ({ id, name: v.name, custom: !!v.custom, seed: v.seed, app: v.app, ...(v.palette ? { palette: v.palette } : {}), ...(v.gallery ? { gallery: v.gallery } : {}), ...(v.galPos ? { galPos: v.galPos } : {}), ...(v.repPos ? { repPos: v.repPos } : {}), ...(v.sectionColor && v.sectionColor !== 'grey' ? { sectionColor: ({ red: 'pink', orange: 'yellow', green: 'mint', violet: 'lilac' })[v.sectionColor] || v.sectionColor } : {}),   /* this morning's saturated keys → the light set */ ...(v.sectionPad ? { sectionPad: v.sectionPad } : {}), n: v.n || 0 })).sort((a, b) => a.n - b.n);
  let active = obj[BOARD_ROW] && obj[BOARD_ROW].active;
  if (!items.length) {
    try { const s = JSON.parse(localStorage.getItem(LEGACY_ITEMS)); if (s && s.items) { items = s.items.filter(e => e && e.id && e.seed && e.seed.type).map(e => ({ id: e.id, name: e.name, custom: !!e.custom, seed: e.seed, app: e.app })); active = s.active; } } catch (err) {}
  }
  items.forEach(e => { delete e.n; });
  return { items, active };
}
// the home's card (Projects, Nov 26, 2026): the edited Symbol once there is one (the Symbol board sets it), else the
// edited Element as its board draws it
const liveElementSvg = () => { const svg = document.querySelector('#board-live-element svg'); return svg ? svg.outerHTML : ''; };
let projectThumb = liveElementSvg;
function writeElements() {
  const obj = {};
  state.elements.forEach((e, i) => { obj[e.id] = { name: e.name, custom: !!e.custom, seed: e.seed, app: e.app, ...(e.palette ? { palette: e.palette } : {}), ...(e.gallery ? { gallery: e.gallery } : {}), ...(e.galPos ? { galPos: e.galPos } : {}), ...(e.repPos ? { repPos: e.repPos } : {}), ...(e.sectionColor ? { sectionColor: e.sectionColor } : {}), ...(e.sectionPad ? { sectionPad: e.sectionPad } : {}), n: i }; });   // the section's colour key and the room it was made bigger by (Dec 4, 2026)
  obj[BOARD_ROW] = { active: state.activeElement };
  try { ELEMENTS.write(obj); } catch (err) {}
  const n = state.elements.length, els = elementUses(state.elements); touchProject(r => ({ counts: { ...(r.counts || {}), elements: n }, uses: { ...(r.uses || {}), elements: els } }));
  saveThumb(() => projectThumb());
}

// ── Element board ───────────────────────────────────────────────────────────────────────────────────────
function mountElementBoard() {
  const B = makeBoard('element');
  const W = 560, GAP = 160, VH = 116;   // board units: the Element's sheet, the room between Elements, its Views strip (~92) + 24 above it
  const frame = ctrl('element-frame'), liveViews = ctrl('board-live-views'), liveEl = ctrl('board-live-element');
  const liveName = liveViews.querySelector('.fvs-board-sheet__label');
  const BOOT = { seed: clone(seedForSnapshot()), app: clone(getElementAppearance()) };   // the Element the page opened with
  // New element and Clear board start from a plain Square (Diego, Dec 4, 2026, O-125: *"di default è quadrata"*; an Arc
  // from Oct 11, 2026): the opening Element's shape settings, as a full-cell Square — the Square's own controls at their
  // defaults (Width / Height 100, Rounding 0, its extras) — without its layers or parts.
  const BLANK = (() => {
    const b = BOOT.seed.type === 'stack' ? { ...clone(BOOT.seed.layers[BOOT.seed.active | 0] || {}), cellShape: BOOT.seed.cellShape } : clone(BOOT.seed);
    ['id', 'part', 'ink', 'name', 'layers', 'parts', 'active', 'customSeed', 'freehandData', 'freehandRaw'].forEach(k => delete b[k]);
    if (b.cellShape === undefined) delete b.cellShape;
    const def = id => { const el = ctrl(id); return el ? +el.defaultValue : undefined; };
    const sq = { rrWidth: def('rg-rr-width'), rrHeight: def('rg-rr-height'), rrCorner: def('rg-rr-corner') };
    ((Organica.shapes.EXTRAS || {}).roundedrect || []).forEach(r => { sq[r.key] = r.def; });
    return { seed: { ...b, ...sq, type: 'roundedrect' }, app: clone(BOOT.app) };
  })();
  const blankElement = () => ({ ...(id => ({ id, name: organicName(id) }))(newId()), custom: false, seed: clone(BLANK.seed), app: clone(BLANK.app), palette: clone(NEW_PALETTE) });
  const newId = () => 'e' + Date.now().toString(36) + Math.floor(Math.random() * 36 ** 3).toString(36);
  const find = id => state.elements.find(e => e.id === id);
  const active = () => state.activeElement;
  const sheetId = id => 'el-' + id, viewsId = id => 'vw-' + id;
  const save = () => writeElements();
  const idle = () => !state.componentEditMode && !state.preFigureSnapshot && state.activeTier !== 'symbol';   // the panel is the active Element (not a cell's scratch pad, not Figure's sandbox, not the Symbol's own Palette)
  const snap = () => { const e = find(active()); if (e && idle()) { e.seed = clone(seedForSnapshot()); e.app = clone(getElementAppearance()); e.palette = livePalette(); e.gallery = liveGallery(); } };
  const drawn = e => withPalette(e.palette, () => withAppearance(e.app, () => buildSeedPreviewSVG(e.seed, 0, false, false, 400, { outline: true })));
  // each Element has its Views above it: the active one's is FVS's live strip, the others are drawn from their snapshot —
  // a click on one edits that Element at that view
  const viewsOf = e => `<div class="fvs-seed-preview-wrap"><div class="fvs-seed-preview">${seedPreviewStates().map(([r, fh, fv, label], i) => `<div class="fvs-seed-tile" role="button" tabindex="0" data-view="${i}" aria-label="Show ${escAttr(e.name)} at ${label}"><div class="fvs-seed-tile__box">${withPalette(e.palette, () => withAppearance(e.app, () => buildSeedPreviewSVG(e.seed, r, fh, fv, 48, { outline: true })))}</div><span class="fvs-seed-tile__label">${label}</span></div>`).join('')}</div></div>`;
  // The name sits above the Views (Diego, Oct 11): made by itself — the saved Element's name when this Element is in the
  // library, else an organic name of its own (Dec 4, 2026; its shape's before) — until it is renamed by hand (double-click
  // the name); an empty name goes back to the made one.
  // The organic names (Diego, Dec 4, 2026: "titoli casuali … ispirati a nomi della natura organici"): a plant or a material
  // of the woods and the shore, then a part of a living thing — 24 × 24. Drawn from the Element's id, so a name never
  // changes and needs no storing; one the board already shows is skipped.
  const NATURE_A = ['Moss', 'Lichen', 'Fern', 'Kelp', 'Coral', 'Amber', 'Willow', 'Sedge', 'Clover', 'Thistle', 'Bramble', 'Alder',
    'Hazel', 'Cedar', 'Juniper', 'Saffron', 'Sorrel', 'Nettle', 'Yarrow', 'Tansy', 'Bracken', 'Heather', 'Sorghum', 'Peat'];
  const NATURE_B = ['spore', 'frond', 'tendril', 'root', 'bloom', 'seed', 'husk', 'pod', 'petal', 'shell', 'gill', 'burl',
    'whorl', 'bud', 'catkin', 'rhizome', 'stem', 'leaf', 'thorn', 'pollen', 'cone', 'bark', 'sprout', 'node'];
  function organicName(id) {
    let h = 2166136261;
    for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }   // FNV-1a: the same id, the same name
    const n = NATURE_A.length * NATURE_B.length, taken = new Set(state.elements.filter(e => e.id !== id).map(e => e.name));
    for (let k = 0; k < n; k++) {
      const i = (h + k * 37) % n, name = NATURE_A[i % NATURE_A.length] + ' ' + NATURE_B[Math.floor(i / NATURE_A.length)];
      if (!taken.has(name)) return name;
    }
    return NATURE_A[h % NATURE_A.length] + ' ' + NATURE_B[h % NATURE_B.length];
  }
  // a library name made by itself (the shape or rule, then the time it was saved — 04-appearance.js, 07-library.js): it
  // names nothing a section could be found by, so a section shows its organic name instead
  const autoName = nm => /\d{1,2}[:.]\d{2}[:.]\d{2}(\s?[AP]M)?$/i.test(String(nm || ''));
  // A name the user typed is never replaced (Dec 4, 2026, pre-launch review: "Poster 04.12.26" read as a made time). A
  // custom name is still a made one only in the colon form toLocaleTimeString writes ("Stack 09:22:57", older Elements).
  const madeTimeName = nm => /\d{1,2}:\d{2}:\d{2}(\s?[AP]M)?$/i.test(String(nm || ''));
  const shapeName = sd => { const nm = t => (SEED_ICONS[t] || {}).name || t; return sd.type === 'stack' ? (sd.parts ? nm(sd.parts.source.type) + ' · parts' : 'Stack') : nm(sd.type); };
  const madeName = () => { const t = orientedElementTile(0, false, false), saved = t && savedElementBySig(tileSig(t)); return (saved && !autoName(saved) ? saved : '') || organicName(active()); };
  const nameLabel = id => B.sheets[viewsId(id)] && B.sheets[viewsId(id)].label;
  function relabel() {
    state.elements.forEach(e => {
      const sh = B.sheets[sheetId(e.id)], lab = nameLabel(e.id);
      if (!sh || !lab || lab.querySelector('input')) return;
      const on = e.id === active();
      sh.el.classList.toggle('is-active', on); B.sheets[viewsId(e.id)].el.classList.toggle('is-active', on);
      lab.textContent = e.name;
      lab.setAttribute('aria-label', e.name + (on ? ' · editing' : '') + ' — drag to move, double-click to rename');
      if (on) { lab.append(el('span', 'fvs-board-sheet__state', { textContent: ' · editing' })); liveEl.setAttribute('aria-label', e.name + ' — double-click or press Enter to open'); }
    });
    if (hooks.syncStepFocus) hooks.syncStepFocus();   // the panel's state line names the edited Element (12-shell.js)
  }
  const nameNow = () => { const e = find(active()); if (e && !e.custom) e.name = madeName(); };
  function rename(id) {
    const e = find(id), lab = nameLabel(id);
    if (!e || !lab || lab.querySelector('input')) return;
    const inp = el('input', 'nc-frame__input fvs-board-sheet__input', { type: 'text', value: e.name });
    const fit = () => { inp.size = Math.max(16, inp.value.length + 2); }; fit(); inp.addEventListener('input', fit);   // the field as wide as the name
    inp.setAttribute('aria-label', 'Element name');
    lab.textContent = ''; lab.append(inp); inp.focus(); inp.select();
    let done = false;
    const end = keep => {
      if (done) return; done = true;
      const v = inp.value.trim();
      if (keep) { if (v) { e.name = v; e.custom = true; } else { e.custom = false; if (e.id === active()) nameNow(); else e.name = organicName(e.id); } }
      inp.remove(); relabel(); save(); lab.focus();
    };
    inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') end(true); if (ev.key === 'Escape') end(false); });
    inp.addEventListener('pointerdown', ev => ev.stopPropagation());
    inp.addEventListener('blur', () => end(true));
  }
  // A group: its name + Views sheet and its Element sheet move together; a click anywhere on it selects all of it.
  function link(id) { B.links[sheetId(id)] = [viewsId(id)]; B.links[viewsId(id)] = [sheetId(id)]; }
  function pin(id, x, y) {   // an Element at (x, y), its Views right above it (a Views position saved beside it is dropped)
    placeSheet(B, sheetId(id), x, y); placeSheet(B, viewsId(id), x, y - VH);
    B.pos[sheetId(id)] = B.sheets[sheetId(id)].p; B.pos[viewsId(id)] = B.sheets[viewsId(id)].p;
  }
  const wireName = (lab, id) => {
    lab.addEventListener('dblclick', ev => { ev.preventDefault(); rename(id()); });
    lab.addEventListener('keydown', ev => { if (ev.key === 'F2' && !lab.querySelector('input')) { ev.preventDefault(); rename(id()); } });
  };
  // the live group: the markup's own sheets, keyed by the Element being edited
  function placeLive(e, x, y) {
    addSheet(B, sheetId(e.id), null, x, y, liveEl);
    addSheet(B, viewsId(e.id), e.name, x, y - VH, liveViews);
    B.sheets[viewsId(e.id)].label.classList.add('nc-frame__label--title');   // the section's title from the start (the landing fit measures it)
    link(e.id); pin(e.id, x, y);
  }
  // another Element: drawn from its snapshot
  function mountStatic(e, x, y) {
    const body = el('div', 'fvs-board-el');
    const sk = sheetScaleOf(cellAspectOf(e.seed));   // a Rectangle: its sheet is its box (Oct 26, 2026)
    body.innerHTML = cropSvgToBox(drawn(e), cellAspectOf(e.seed), 400);
    body.style.setProperty('--el-kw', String(sk.kw)); body.style.setProperty('--el-kh', String(sk.kh));
    seenKh[e.id] = sk.kh;
    const s = addSheet(B, sheetId(e.id), null, x, y, body);
    s.classList.add('fvs-board-element');
    const vb = el('div', 'fvs-board-views-static');
    vb.innerHTML = viewsOf(e);
    const v = addSheet(B, viewsId(e.id), e.name, x, y - VH, vb);
    v.classList.add('fvs-board-views');
    B.sheets[viewsId(e.id)].label.classList.add('nc-frame__label--title');
    v.querySelector('.fvs-board-sheet__label').setAttribute('aria-label', e.name + ' — drag to move, double-click to rename');
    wireName(B.sheets[viewsId(e.id)].label, () => e.id);
    link(e.id); pin(e.id, x, y);
    vb.addEventListener('pointerdown', ev => { if (ev.button === 0 && !isPanKey(ev)) selectSheets(B, [viewsId(e.id)]); });
    vb.addEventListener('click', ev => {
      const t = ev.target.closest('[data-view]');
      ev.stopPropagation();
      activate(e.id);
      if (t) setElementView(+t.dataset.view);
    });
    vb.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('[data-view]')) { ev.preventDefault(); ev.target.click(); } });
    body.addEventListener('pointerdown', ev => { if (ev.button === 0 && !isPanKey(ev)) selectSheets(B, [sheetId(e.id)]); });
    body.addEventListener('click', ev => { ev.stopPropagation(); activate(e.id); });
  }
  const dropGroup = (id, keepEl) => { removeSheet(B, sheetId(id), keepEl); removeSheet(B, viewsId(id), keepEl); };
  const posOf = id => ({ ...B.sheets[sheetId(id)].p });
  // each Element's sheet height in board units: a Portrait Rectangle is taller (Oct 26, 2026); seen = as last drawn
  const seenKh = {}, seenKw = {}, hOf = id => W * (seenKh[id] || 1);
  const lowestId = () => state.elements.filter(e => B.sheets[sheetId(e.id)]).reduce((a, b) => (posOf(b.id).y > posOf(a.id).y ? b : a)).id;
  // where New element puts the next one: under the lowest Element, lined up with it (the New element sheet stood there
  // until Dec 4, 2026 — now the floatbar's +, O-125)
  const belowLowest = () => { const id = lowestId(), p = posOf(id); return { x: p.x, y: p.y + hOf(id) + GAP + VH }; };
  // the live sheet changed height (a box chosen, another Element edited): the Elements below it move by as much
  sheetResized = sk => {
    const id = active(), was = seenKh[id] || 1, kw = sk.kw !== seenKw[id];
    seenKh[id] = sk.kh; seenKw[id] = sk.kw;
    if (!B.sheets[sheetId(id)]) return;
    if (Math.abs(sk.kh - was) < 1e-6) { if (kw) requestAnimationFrame(() => drawRings(B)); return; }   // wider only: the selection ring follows
    const y0 = posOf(id).y, dy = W * (sk.kh - was);
    state.elements.forEach(e => { if (e.id !== id && B.sheets[sheetId(e.id)] && posOf(e.id).y > y0) { const p = posOf(e.id); pin(e.id, p.x, p.y + dy); } });
    B.save(); requestAnimationFrame(() => drawRings(B));
  };
  function activate(id) {
    if (id === active() || !find(id)) return;
    if (rt.partEdit) setPartEdit(false);
    snap();
    const prev = find(active()), next = find(id), pp = posOf(prev.id), np = posOf(next.id);
    dropGroup(next.id);            // its drawing goes: the live sheets take its place
    dropGroup(prev.id, true);      // the live sheets leave the Element they showed (kept in the page)
    state.activeElement = id;
    placeLive(next, np.x, np.y);
    mountStatic(prev, pp.x, pp.y);
    applyElementSnapshot(next.seed, next.app);
    applyPalette(next.palette);
    applyGallery(next.gallery);
    onAppearanceChange(); renderGallery(); renderSeedPreview();
    selectSheets(B, [sheetId(id)]);
    relabel(); save(); B.save(); rebase();
  }
  function add() {
    live.stepFocus = 'element';   // a new Element: its own panel (Dec 4, 2026 — the contextual step)
    snap();
    const e = blankElement();
    state.elements.push(e);
    const at = belowLowest();
    mountStatic(e, at.x, at.y);
    activate(e.id);
    requestAnimationFrame(() => B.fit());   // the whole board: the Views stay in sight
  }
  // Undo (Diego, Oct 11, 2026): Delete and Clear board each keep a step — the list and the places as they were
  const undoStack = [], UNDO_MAX = 20, undoBtn = ctrl('btn-board-undo-element');
  // one Undo for the step (Dec 3, 2026): the Element's own steps and its Components' (Generate, Add, Clear, Colourways,
  // Save as new component — 06-component-ui.js), the newer first
  const syncUndo = () => { undoBtn.disabled = !undoStack.length && componentUndoTop() == null; };
  syncBoardUndo = syncUndo;
  const componentsNewer = () => { const c = componentUndoTop(); return c != null && (!undoStack.length || c > (undoStack[undoStack.length - 1].t || 0)); };
  // …and every edit to the Element (Diego, Oct 26, 2026: "sull'element metti i comandi cmd z e undo"): a change that
  // settles (500 ms after the last input / click — a slider drag is one step) keeps what the Element was before it
  let editBase = null, editT = 0;
  const editSnap = () => { const e = find(active()); return e ? { el: e.id, seed: clone(e.seed), app: clone(e.app), palette: clone(e.palette) } : null; };
  const editKey = u => JSON.stringify([u.seed, u.app, u.palette]);
  const rebase = () => { clearTimeout(editT); editT = 0; snap(); editBase = editSnap(); };
  function noteEdit() {
    clearTimeout(editT); editT = 0;
    if (state.activeTier !== 'element' || !idle()) return;
    snap();
    const now = editSnap();
    if (!now) return;
    if (editBase && editBase.el === now.el && editKey(editBase) !== editKey(now)) {
      undoStack.push({ kind: 'edit', t: Date.now(), ...editBase });
      if (undoStack.length > UNDO_MAX) undoStack.shift();
      syncUndo();
    }
    editBase = now;
  }
  const editLater = () => { if (state.activeTier !== 'element') return; clearTimeout(editT); editT = setTimeout(noteEdit, 500); };
  ['input', 'change', 'pointerup', 'keyup', 'click'].forEach(t => document.addEventListener(t, editLater, true));   // click: a keyboard-pressed button too
  function pushUndo() {
    snap();
    undoStack.push({ t: Date.now(), items: clone(state.elements), active: active(), pos: clone(B.pos) });
    if (undoStack.length > UNDO_MAX) undoStack.shift();
    syncUndo();
  }
  function undo() {
    if (state.activeTier === 'element') noteEdit();   // a change not settled yet is a step of its own first
    if (componentsNewer()) { undoComponents(); syncUndo(); return; }
    const u = undoStack.pop();
    if (!u) return;
    if (u.kind === 'edit') {   // an edit: the Element as it was before it
      if (!find(u.el)) { syncUndo(); return; }
      if (rt.partEdit) setPartEdit(false);
      if (u.el !== active()) activate(u.el);
      applyElementSnapshot(clone(u.seed), clone(u.app));
      applyPalette(clone(u.palette));
      onAppearanceChange(); renderGallery(); renderSeedPreview();
      rebase(); nameNow(); relabel(); save(); syncUndo(); syncClear();
      return;
    }
    if (u.kind === 'parts') {   // Delete on parts: the parts come back (on their Element, edited again if another is)
      if (!find(u.el)) { syncUndo(); return; }
      if (u.el !== active()) activate(u.el);
      const L = state.layers;
      if (L && L.parts) { L.parts.removed = u.removed; syncPartLayers(L); rt.partSel = new Set(); layersChanged(); }
      syncUndo(); return;
    }
    snap();
    const cur = find(active());   // the Element being edited keeps what was done to it since
    const was = cur && u.items.find(e => e.id === cur.id);   // …but its section as it was (Tidy up, Hide contents, its colour — Dec 4, 2026)
    if (was) { if (was.sectionPad) cur.sectionPad = was.sectionPad; else delete cur.sectionPad; if (was.sectionColor) cur.sectionColor = was.sectionColor; else delete cur.sectionColor; }
    Object.assign(B.pos, u.pos);
    load({ items: u.items.map(e => (cur && e.id === cur.id ? cur : e)), active: u.active });
    selectSheets(B, []); save(); B.save(); syncUndo(); syncClear();
  }
  undoBtn.addEventListener('click', undo);
  boardPushUndo = pushUndo;   // the sections' Tidy up / Hide contents / colour keep a step (the Components' half of the board)
  document.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || state.activeTier !== 'element' || (!undoStack.length && !editT && componentUndoTop() == null)) return;   // editT: a change still settling
    if (fvsIsTypingTarget(e.target) || (pv('sel-seed-type') === 'freehand' && fhCanUndo())) return;   // text fields keep their own undo; a drawing with points keeps ⌘Z (12-shell.js), a blank one leaves it here
    e.preventDefault(); undo();
  });
  function remove(id) {
    if (id === active() || state.elements.length < 2) return;
    const i = state.elements.findIndex(e => e.id === id);
    if (i < 0) return;
    state.elements.splice(i, 1);
    dropGroup(id);
    save(); B.save(); drawRings(B);
  }
  function layout() {   // one under the other, each with its Views above
    let y = VH;   // each under the one before, by its own height (a Portrait Rectangle is taller)
    state.elements.forEach(e => {
      const p = B.pos[sheetId(e.id)] || { x: 0, y };
      y += VH + W * sheetScaleOf(cellAspectOf(e.seed)).kh + GAP;
      if (e.id === active()) placeLive(e, p.x, p.y); else mountStatic(e, p.x, p.y);
    });
    relabel();
  }
  function load(list) {   // a list from the store (boot, or another device): the board drawn again
    if (rt.partEdit) setPartEdit(false);
    selectSheets(B, []);
    const kept = { ...B.pos };   // the sheets go and come back: their places stay
    state.elements.forEach(e => dropGroup(e.id, e.id === active()));
    Object.assign(B.pos, kept);
    state.elements = list.items.map(e => ({ ...e, name: e.name || organicName(e.id) }));
    // made names of before (the prototype's numbered ones, a shape's) become organic ones; a saved Element's name stays
    state.elements.forEach(e => { if ((!e.custom && (/^Element \d+$/.test(e.name) || e.name === shapeName(e.seed))) || (e.custom ? madeTimeName(e.name) : autoName(e.name))) { e.name = organicName(e.id); e.custom = false; } });
    state.activeElement = state.elements.some(e => e.id === list.active) ? list.active : state.elements[0].id;
    const cur = find(active());
    applyElementSnapshot(cur.seed, cur.app);
    applyPalette(cur.palette);
    applyGallery(cur.gallery);
    onAppearanceChange(); renderGallery(); renderSeedPreview();
    layout(); rebase();
  }
  // first: the list as saved (or one Element, the one the page opened with)
  const first = readElements();
  if (first.items.length) load(first);
  else {
    applyPalette({ ...livePalette(), paperColor: NEW_PALETTE.paperColor });   // a new Project's first Element: a transparent Paper too (Diego, Dec 2, 2026)
    state.elements = [{ ...(id => ({ id, name: organicName(id) }))(newId()), custom: false, seed: clone(BOOT.seed), app: clone(BOOT.app), palette: livePalette() }];
    state.activeElement = state.elements[0].id;
    layout(); rebase();
  }
  // the account's copy (signed in): drawn when it arrives, and again when another device changes it
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  rt.boardPulls.push(ELEMENTS.pull().then(() => { const l = readElements(); if (l.items.length && !same(l.items, state.elements.map(e => ({ ...e })))) load(l); else save(); }).catch(() => {}));
  ELEMENTS.onSync(() => {
    const l = readElements();
    if (!l.items.length || same(l.items, state.elements)) return;
    snap(); const keep = clone(find(active()));
    load({ items: l.items.map(e => (e.id === keep.id ? keep : e)), active: active() });   // the Element being edited stays as it is here
  });

  const newBtn = ctrl('btn-element-new');   // the floatbar's Board group (Dec 4, 2026, O-125 — as New symbol)
  newBtn.innerHTML = Organica.icons.get('plus');
  newBtn.addEventListener('click', () => { exitSingle(); add(); });   // from the single view: back to the board, framed
  wireName(liveName, active);
  // keep the active snapshot current (panel edits) — saved a moment after the last change, and when leaving
  let t = 0;
  // …and the Component board's labels follow a made name that changed meanwhile (a shape changed, then Component opened
  // within the delay: its area kept the old name — found Oct 12, 2026)
  const later = () => { clearTimeout(t); t = setTimeout(() => { if (!idle()) return; snap(); const was = (find(active()) || {}).name; nameNow(); relabel(); save(); syncClear(); if (state.activeTier === 'element' && (find(active()) || {}).name !== was) galleryDrawn(); }, 400); };
  [frame, liveViews].forEach(n => n.addEventListener('click', later, true));   // a save to the library (the circles on the frame / Views) names it
  window.addEventListener('pagehide', () => { snap(); save(); });
  // the selection: a click anywhere on the live group selects it
  // the innermost hit wins (Oct 11, 2026): a press on a part of the divided Element picks the part (07-library.js) and
  // leaves the board selection empty, so Delete acts on the part; anywhere else on the Element selects its group
  [liveViews.querySelector('.fvs-board-sheet__body'), liveEl].forEach(n => n.addEventListener('pointerdown', ev => {
    if (ev.button !== 0 || isPanKey(ev) || B.single) return;
    if (ev.target.closest && ev.target.closest('#element-svg [data-part]') && parts().length) { selectSheets(B, []); return; }
    selectSheets(B, [sheetId(active())]);
  }));
  // Delete on a selected Element group removes it from the board — the one being edited too (Diego, Oct 11, 2026: a
  // blank New element you don't want must go): editing moves to the nearest Element left first. The last one stays.
  document.addEventListener('keydown', ev => {
    if (state.activeTier !== 'element' || B.single || (ev.key !== 'Delete' && ev.key !== 'Backspace') || fvsIsTypingTarget(ev.target)) return;
    let ids = [...new Set([...B.selected].filter(k => k.startsWith('el-') || k.startsWith('vw-')).map(k => k.slice(3)))].filter(find);
    if (!ids.length) return;   // no group selected: the picked parts' Delete (below)
    ev.preventDefault();
    if (rt.partSel.size) { rt.partSel = new Set(); layersChanged(); }   // a group selected after a part pick: the group wins
    const left = state.elements.filter(e => !ids.includes(e.id));
    if (!left.length) { ids = ids.filter(id => id !== active()); if (!ids.length) return; }
    pushUndo();
    if (ids.includes(active())) {
      const y = posOf(active()).y;
      const next = state.elements.filter(e => !ids.includes(e.id)).reduce((a, b) => (Math.abs(posOf(b.id).y - y) < Math.abs(posOf(a.id).y - y) ? b : a));
      activate(next.id);
    }
    ids.forEach(remove);
    selectSheets(B, []);
  });
  // Clear board: every Element goes, one fresh Square is left — as Symbol's Clear
  const canon = v => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v);   // key order is not content
  const sameContent = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  const asBlank = sd => Object.keys(BLANK.seed).every(k => sameContent(sd[k], BLANK.seed[k]));   // the fields a fresh Square sets (the live snapshot adds derived ones)
  // clear = one blank Element with no Components (the Components are on this board since Dec 3, 2026)
  const isClear = () => state.elements.length === 1 && !state.components.length && asBlank(find(active()).seed) && sameContent(find(active()).app, BLANK.app) && sameContent(livePalette(), withPalette(NEW_PALETTE, livePalette));
  function clearAll() {
    if (rt.partEdit) setPartEdit(false);
    selectSheets(B, []);
    state.elements.forEach(e => { dropGroup(e.id, e.id === active()); });
    state.elements.forEach(e => { delete B.pos[sheetId(e.id)]; delete B.pos[viewsId(e.id)]; });
    const e = blankElement();
    state.elements = [e]; state.activeElement = e.id;
    live.stepFocus = 'element';   // the fresh Square's own panel
    placeLive(e, 0, VH);
    applyElementSnapshot(clone(BLANK.seed), clone(BLANK.app));
    applyPalette(NEW_PALETTE);
    // an empty set of its own, not the starter one: Clear board leaves the board empty, Components too (Dec 3, 2026 —
    // the Components are on this board now; ⌘Z brings Elements and Components back together)
    e.gallery = { components: [], selectedId: null, explicit: false, auto: false, sig: null };
    applyGallery(clone(e.gallery));
    onAppearanceChange(); renderGallery(); renderSeedPreview();
    relabel(); save(); B.save(); rebase();
    requestAnimationFrame(() => B.fit());
  }
  const clearBtn = ctrl('btn-board-clear-element');
  const syncClear = () => { snap(); clearBtn.disabled = isClear(); };
  clearBtn.addEventListener('click', () => { pushUndo(); clearAll(); syncClear(); });
  boardActivate = id => activate(id); elementBoard = B; elementSaveNow = () => { snap(); save(); syncClear(); };

  // the parts of a divided Element, and the ones picked (the marquee below)
  const parts = () => (state.layers && state.layers.parts ? state.layers.items.filter(l => l.part) : []);
  const picked = () => {
    const L = state.layers, ids = new Set(rt.partSel);
    if (L && L.items[L.active] && L.items[L.active].part) ids.add(L.items[L.active].id);
    return ids;
  };

  // Every redraw of the Element (renderElementFrame): the list kept current.
  elementDrawn = () => { later(); };

  // Double-click an Element (or Enter on it) = its single view, the classic Element page — a view to work in, nothing
  // more: the Element is edited on the board (Diego, Oct 11, 2026). Back to board / Esc return.
  const enterSingle = () => { if (B.single) return; setSingle(B, true); renderSeedPreview(); ctrl('btn-element-board-back').focus({ preventScroll: true }); };
  const exitSingle = () => { if (!B.single) return; setSingle(B, false); renderSeedPreview(); };
  ctrl('btn-element-board-back').addEventListener('click', exitSingle);
  // A saved Element or Component double-clicked in the rail or opened from the Library (Diego, Dec 4, 2026: "al doppio
  // click … si apre all'edit"): it comes in as a new Element on the board — the Elements already there are left as they
  // are — fill() puts the saved content in the live panel, then its edit opens: the single view for an Element,
  // Component Edit for a Component (fill() made it the one candidate and selected it)
  openFromLibrary = (name, fill, open) => {
    if (state.componentEditMode) exitComponentEditMode();   // another one was open: its edit is left first
    exitSingle(); add(); fill();
    const e = find(active());
    if (e) { if (madeTimeName(name)) { e.name = organicName(e.id); e.custom = false; } else { e.name = name; e.custom = true; } }   // a made library name: the organic one
    elementSaveNow(); relabel(); rebase(); later();
    if (open === 'component') { if (state.selectedId != null) enterComponentEditMode(state.selectedId); }
    else enterSingle();
  };
  // the single view only — Element editing is on the board (Oct 11, 2026); the part the double-click's first press
  // picked is dropped, so one Esc returns
  const openEdit = () => { if (rt.partSel.size) { rt.partSel = new Set(); layersChanged(); } enterSingle(); };
  // the second press of a double-click, not dblclick: in Edit the first click redraws the parts, and a dblclick whose
  // first target left the page never comes
  frame.addEventListener('mousedown', e => { if (e.detail !== 2 || e.button !== 0 || B.single || e.target.closest('button')) return; e.preventDefault(); openEdit(); });
  liveEl.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === liveEl && !B.single) { e.preventDefault(); openEdit(); } });
  // Esc / Back: one step back to the board (Diego, Oct 11 — "2 Backs"): Edit opened in the single view leaves both at
  // once (07-library.js leaves Edit; the view follows here); the single view alone (a plain-layer stack) leaves too.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !B.single || state.activeTier !== 'element' || fvsIsTypingTarget(e.target) || overlayOpen()) return;
    if (rt.partSel.size) return;   // picked parts go first (07-library.js), the view on the next Esc
    e.preventDefault(); exitSingle();
  }, true);
  // Parts, the Symbol way: marquee + ⌘.
  cellEditor(B, {
    frame,
    active: () => !!rt.partEdit && parts().length > 0,
    cells: () => [...frame.querySelectorAll('#element-svg [data-part]')],
    key: c => c.getAttribute('data-part'),
    hit: shapeInRect,
    selection: () => picked(),
    select(keys, add) {
      const L = state.layers;
      const next = new Set(add ? [...picked(), ...keys] : keys);
      rt.partSel = next;
      const i = L.items.findIndex(l => next.has(l.id));
      if (i >= 0 && i !== L.active) selectLayer(i); else layersChanged();
    },
  });
  // Delete on picked parts (on the board): those parts leave the Element (O-67 e, Diego, Oct 11, 2026 — not a join:
  // join = Division back to None). One part always stays; ⌘Z / Undo brings them back; another Division starts whole.
  document.addEventListener('keydown', ev => {
    if (state.activeTier !== 'element' || ev.defaultPrevented || (ev.key !== 'Delete' && ev.key !== 'Backspace') || fvsIsTypingTarget(ev.target) || overlayOpen()) return;
    const L = state.layers;
    if (!L || !L.parts) return;
    const all = parts(), keys = all.filter(l => rt.partSel.has(l.id)).map(l => l.part);   // the explicit picks only
    if (!keys.length) return;
    ev.preventDefault();
    if (keys.length >= all.length) { ctrl('part-hint').textContent = 'One part stays — choose None in Division to join the parts'; return; }
    syncActiveLayer();
    const before = (L.parts.removed || []).slice();
    undoStack.push({ kind: 'parts', t: Date.now(), el: active(), removed: before });
    if (undoStack.length > UNDO_MAX) undoStack.shift();
    L.parts.removed = [...new Set([...before, ...keys])];
    rt.partSel = new Set();
    syncPartLayers(L);
    layersChanged(); syncUndo();
  });
  B.fitFocus = () => B.fit([sheetId(active())]);
  // landing on the Element step: zoom on the first Element only, its sheet and Views (Diego, Oct 11, 2026)
  B.firstFit = () => { const e = state.elements[0]; if (e) B.fit([viewsId(e.id), sheetId(e.id)], { centred: true }); else B.fit(); };
  requestAnimationFrame(syncClear);   // the board as it opens: nothing to clear on a fresh one
}

// ── Component board ─────────────────────────────────────────────────────────────────────────────────────
function mountComponentBoard() {
  // The Component board keeps only Component Edit's single view (Dec 3, 2026): the generated components sit on the
  // Element board (G), each Element's area beside its Element.
  const B = makeBoard('component'), G = elementBoard;
  const gal = ctrl('gallery'), frame = ctrl('component-edit-frame');
  addSheet(G, 'gallery', 'Generated components', 0, 0, ctrl('board-gallery'));
  // Each Element is a section (Diego, Dec 4, 2026 — FigJam's sections, the Components *below*): its Views, its sheet and
  // its Components area move as one (G.carry: carried along by a drag or the arrows, not selected with it — a press on a
  // Component never selects the Element), the area always right under the Element; after a move the sections that
  // overlap are pushed down (layoutAreas). The old repPos (an area placed beside, Dec 4 morning) is left in place, unread.
  const elAfter = G.afterMove;
  G.afterMove = ids => { if (elAfter) elAfter(ids); layoutAreas(); };
  // what Export takes on the Element step: the last thing pressed on the board, the Element or one of its Components
  // …and the floatbar and the panel (Dec 4, 2026 — 12-shell.js syncStepFocus)
  const focusOn = what => { if (live.stepFocus !== what) { live.stepFocus = what; if (hooks.syncStepFocus) hooks.syncStepFocus(); } };
  // the whole area counts — a candidate, the empty note, the label (an Element with no Components yet still reaches
  // its Rule); the Element's sheet and its Views count for the Element; an empty press keeps the last focus
  const focusOf = t => { const sh = t.closest && t.closest('[data-sheet]'), id = sh ? sh.dataset.sheet : ''; return id === 'gallery' || id.startsWith('gl-') ? 'component' : id.startsWith('el-') || id.startsWith('vw-') ? 'element' : null; };
  G.board.addEventListener('pointerdown', ev => { if (ev.button !== 0) return; const f = focusOf(ev.target); if (f) focusOn(f); }, true);
  G.board.addEventListener('focusin', ev => { const f = focusOf(ev.target); if (f) focusOn(f); });   // the keyboard too
  galleryZoomTo(2);   // the candidates at 2× on the board
  // Double-click a candidate (or Enter on the selected one, 05-render-component.js) = Component Edit in its single view: the classic page — toolbar, part
  // colours, the fixed sheet — with the board hidden, the same as an Element's (Diego, Oct 11). Back to board / Esc return.
  // the second press of a double-click, not dblclick: a first click on another Element's Component makes that Element
  // the edited one, and its area is redrawn live under the pointer (a dblclick needs both presses on one node)
  gal.addEventListener('mousedown', e => {
    if (e.detail !== 2 || e.button !== 0 || e.target.closest('.fvs-thumb-quicksave, .fvs-thumb-tile')) return;
    const w = e.target.closest('.fvs-thumb-wrap');
    if (!w) return;
    const comp = state.components[[...gal.children].indexOf(w)];
    if (comp) { e.preventDefault(); enterComponentEditMode(comp.id); }
  });
  // A saved Element dragged from the Library rail onto a cell, or onto the selection.
  const CE_RAIL = {
    cellSel: '#component-edit-frame [data-cell-index]',
    apply(kind, name, idx) {
      if (kind !== 'element') { railNotice('A Component cell takes an Element'); return; }
      const e = ELEMENT_LIB.read()[name];
      if (!e || !e.seed) { railNotice('This Element was saved without its settings'); return; }
      const content = { source: 'seed', seedType: e.seed.type, seedParams: clone(e.seed), appearance: e.appearance || state.componentEditDefaultAppearance };
      const targets = idx != null && !rt.cePicked.has(idx) ? [idx] : [...rt.cePicked];
      ceSnapshot();
      targets.forEach(i => { const c = state.componentEditCells[i]; if (c && !c.locked) { c.content = clone(content); delete c.empty; } });
      renderComponentEditCanvas(); syncCeCellProps();
    },
  };
  componentEdit = on => {
    setSingle(B, on);
    if (on) setRailTarget(CE_RAIL);
    else { if (rt.railTarget === CE_RAIL) setRailTarget(null); }
  };
  // Component cells, the Symbol way.
  let lastPicked = new Set();
  cellEditor(B, {
    frame,
    active: () => !!state.componentEditMode,
    cells: () => [...frame.querySelectorAll('[data-cell-index]')],
    key: c => +c.dataset.cellIndex,
    selection: () => rt.cePicked,
    wasSelected: k => lastPicked.has(k),
    select(keys, add) {
      const next = new Set(add ? [...rt.cePicked, ...keys] : keys);
      rt.cePicked = next;
      if (next.size) selectComponentEditCell(Math.min(...next)); else renderComponentEditCanvas();
    },
    choose: () => openChooseForCells(),
  });
  frame.addEventListener('pointerdown', () => { lastPicked = new Set(rt.cePicked); }, true);
  document.addEventListener('keydown', e => {
    if (!state.componentEditMode || state.activeTier !== 'component' || fvsIsTypingTarget(e.target)) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && rt.cePicked.size && !overlayOpen()) {   // the picked cells emptied (cell.empty: nothing drawn, still selectable — Oct 14, 2026)
      e.preventDefault();
      ceSnapshot();
      rt.cePicked.forEach(i => { const c = state.componentEditCells[i]; if (c && !c.locked) { c.empty = true; delete c.content; delete c.partInks; } });
      renderComponentEditCanvas(); syncCeCellProps();
    }
    if (e.altKey && !e.metaKey && !e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && rt.cePicked.size && !overlayOpen() && !ctrl('ce-row-cellprop-order').hidden) {   // ⌥↑ / ⌥↓: Bring forward / Send backward
      e.preventDefault();
      ceOrder(e.key === 'ArrowUp' ? 1 : -1);
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a' && !overlayOpen()) {   // every cell (Tropism Phase 0)
      e.preventDefault();
      rt.cePicked = new Set(state.componentEditCells.map((_, i) => i));
      selectComponentEditCell(0);
    }
    if (e.key === 'Escape' && !e.defaultPrevented && !overlayOpen()) { e.preventDefault(); exitComponentEditMode(); }
  });
  G.fitFocus = () => G.fit(['el-' + state.activeElement, 'vw-' + state.activeElement, 'gallery'].filter(k => G.sheets[k]));

  // One "Generated components" area per Element (O-67 d, Diego, Oct 11, 2026), in the Element board's order, one under
  // the other: the edited Element's is the live #board-gallery; the others are drawn from their Element's snapshot
  // (its seed, appearance and Palette). Each starts with a thumbnail of its Element — a double-click there edits it on
  // the Element board. A Component 4 across (fvs.css). Generate / Clear in the panel act on the edited Element's.
  const liveSheet = ctrl('board-gallery'), liveLabel = liveSheet.querySelector(':scope > .fvs-board-sheet__label');
  const liveEl = el('div', 'fvs-board-gallery__el');
  liveSheet.querySelector('.fvs-board-sheet__body').prepend(liveEl);
  const statics = new Map();   // element id → { key, sheet }
  const nameOf = e => e.name || 'Element';
  // an Element's own set: filled, or emptied on purpose (Clear board / Generate → auto false); an untouched empty one
  // gets the starter set, as the edited one does when the step opens
  const hasOwnSet = e => !!(e.gallery && e.gallery.components && (e.gallery.components.length || e.gallery.auto === false));
  const elThumb = (e, live) => (live ? withAppearance(getElementAppearance(), () => buildSeedPreviewSVG(seedForSnapshot(), 0, false, false, 160, { outline: true, crop: true }))
    : withPalette(e.palette, () => withAppearance(e.app, () => buildSeedPreviewSVG(e.seed, 0, false, false, 160, { outline: true, crop: true }))));   // a Rectangle: its box alone
  const elButton = (host, e, live) => {
    host.innerHTML = `<div class="fvs-board-gallery__el-box" role="button" tabindex="0" aria-label="${escAttr(nameOf(e))} — double-click or press Enter to open it on the Element board">${elThumb(e, live)}</div><span class="fvs-thumb-caption fvs-board-gallery__el-cap">Element</span>`;   // the baseline the Components are made from (Diego, Oct 11)
    host.firstElementChild.style.setProperty('--el-ar', String(cellAspectOf(live ? seedForSnapshot() : e.seed)));   // the box's own proportions (Oct 23, 2026)
  };
  const goToElement = id => {
    boardActivate(id);
    setTier('element');
    requestAnimationFrame(() => { if (elementBoard) elementBoard.fit(['vw-' + id, 'el-' + id], { centred: true }); ctrl('board-live-element').focus({ preventScroll: true }); });
  };
  // another Element's area is drawn on ITS cell shape (Diego, Oct 11: the cell shape belongs to the edited Element —
  // changing it never redraws the others): the grid, the starter set and the thumbnail box all follow it
  const onCellShapeOf = (e, fn) => {
    const prev = state.cellShape, pa = state.cellAspect, po = state.gridOverride;
    state.cellShape = cellShapeOf(e.seed); state.cellAspect = cellAspectOf(e.seed);
    try { state.gridOverride = po || ownGridOf(e); return fn(); } finally { state.cellShape = prev; state.cellAspect = pa; state.gridOverride = po; }
  };   // its box too (Oct 23, 2026)
  // …and on ITS Columns × Rows (Nov 22, 2026): since Oct 27 each Element keeps its own Grid with its Generated components
  // (gallery.panel); drawn on the panel's grid, a 3×3 group beside a 2×2 one read cells that do not exist (TypeError)
  function ownGridOf(e) {
    const p = e && e.gallery && e.gallery.panel;
    if (!p || state.cellShape !== 'square' || state.loomGrid) return null;
    const cols = +p['rg-grid-cols'], rows = +p['rg-grid-rows'], g = getGrid();
    if (!(cols > 0 && rows > 0) || (cols === g.cols && rows === g.rows)) return null;
    const own = { ...g, cols, rows }; delete own.colWeights; delete own.rowWeights;
    return own;
  }
  const thumbBoxOf = e => onCellShapeOf(e, () => { const sz = frameDims(getGrid()); return fitThumbBox(sz.w, sz.h, Math.round(GALLERY_THUMB * rt.galleryZoom)); });
  function staticHTML(e) { return onCellShapeOf(e, () => staticHTMLNow(e)); }
  function staticHTMLNow(e) {
    const g = hasOwnSet(e) ? e.gallery : { components: starterComponents(), selectedId: null };   // never filled: the starter set (b)
    const grid = getGrid(), size = frameDims(grid);
    if (!g.components.length) return `<p class="hint fvs-board-gallery__empty">No generated components yet</p>`;
    return withPalette(e.palette, () => withAppearance(e.app, () => g.components.map((c, k) =>
      `<div class="fvs-thumb-wrap"><button type="button" class="fvs-thumb" data-k="${k}" aria-pressed="false" aria-label="Component ${escAttr(ruleLabel(c.ruleSource))} ${escAttr(c.id)} of ${escAttr(nameOf(e))} — double-click to edit">${componentThumbMarkup(c, gridOf(c), e.seed, c.grid || c.tile ? frameDims(gridOf(c)) : size)}</button><span class="fvs-thumb-caption">${escAttr(componentCaption(c))}</span></div>`).join('')));
  }
  function staticSheet(e) {
    const id = 'gl-' + e.id;
    let rec = statics.get(e.id);
    if (!rec) {
      const body = el('div', 'fvs-board-gallery fvs-board-gallery--static');
      const elHost = el('div', 'fvs-board-gallery__el'), grid = el('div', 'fvs-board-gallery__grid');
      body.append(elHost, grid);
      const sheet = addSheet(G, id, '', 0, 0, body);
      sheet.classList.add('fvs-board-gallery-sheet');
      // a click on its label (not a drag) makes its Element the edited one — the selection and the edited Element agree
      // (Diego, Oct 23, 2026: "it generated a different element than the selected one")
      sheet.addEventListener('click', ev => { const lab = ev.target.closest('.fvs-board-sheet__label'); if (!lab || lab.parentElement !== sheet) return; const eid = [...statics.entries()].find(([, r]) => r.sheet === sheet); if (eid) boardActivate(eid[0]); });
      rec = { key: '', sheet, body, elHost, grid, id };
      statics.set(e.id, rec);
      // a click on a Component: its Element becomes the edited one, then that Component is selected (the live click)
      grid.addEventListener('click', ev => {
        const b = ev.target.closest('button[data-k]');
        if (!b) return;
        const k = +b.dataset.k, eid = [...statics.entries()].find(([, r]) => r === rec)[0];
        boardActivate(eid);
        const wrap = gal.children[k], btn = wrap && wrap.querySelector('button.fvs-thumb');
        if (btn) { btn.click(); btn.focus({ preventScroll: true }); }
      });
    }
    return rec;
  }
  function syncSheets() {
    if (state.activeTier !== 'element' || state.componentEditMode) return;
    const act = state.activeElement;
    const tw = getComputedStyle(gal).getPropertyValue('--thumb-w');
    // the edited Element's area: its label and thumbnail
    const ae = state.elements.find(e => e.id === act);
    if (ae) {
      // the count sits in the area's label (Diego, Oct 23, 2026: "move this 51 possible components … to the component here")
      const n = state.components.length, cnt = n ? ' · ' + n.toLocaleString() : '';
      // inside its section since Dec 4, 2026: the section's tab carries the name — the area says what it holds
      liveLabel.textContent = 'Generated components' + cnt;
      liveLabel.setAttribute('aria-label', 'Generated components' + (n ? ` · ${n.toLocaleString()} component${n === 1 ? '' : 's'}` : '') + ' of ' + nameOf(ae) + ' — drag to move the section');   // the visible words first
      elButton(liveEl, ae, true);
      liveEl.style.setProperty('--thumb-w', tw);
    }
    // the others: drawn again only when their Element or the grid changed
    const keep = new Set();
    state.elements.forEach(e => {
      if (e.id === act) return;
      keep.add(e.id);
      const rec = staticSheet(e);
      const key = JSON.stringify([onCellShapeOf(e, getGrid), rt.galleryZoom, e.name, e.seed, e.app, e.palette, e.gallery]);
      if (rec.key !== key) {
        rec.key = key;
        rec.grid.innerHTML = staticHTML(e);
        rec.grid.style.setProperty('--gal-cols', galleryCols(hasOwnSet(e) ? e.gallery.components.length : rec.grid.children.length));
        elButton(rec.elHost, e, false);
        const lab = rec.sheet.querySelector(':scope > .fvs-board-sheet__label');
        const n = hasOwnSet(e) ? e.gallery.components.length : 0, cnt = n ? ' · ' + n.toLocaleString() : '';
        if (lab) { lab.textContent = 'Generated components' + cnt; lab.setAttribute('aria-label', 'Generated components' + (n ? ` · ${n.toLocaleString()} component${n === 1 ? '' : 's'}` : '') + ' of ' + nameOf(e) + ' — drag to move the section'); }
      }
      const bx = thumbBoxOf(e); rec.body.style.setProperty('--thumb-w', bx.w + 'px'); rec.body.style.setProperty('--thumb-h', bx.h + 'px');
    });
    [...statics.keys()].forEach(id => { if (!keep.has(id)) { removeSheet(G, statics.get(id).id); statics.delete(id); } });
    requestAnimationFrame(() => { layoutAreas(); fitIfRegrown(); });
  }
  // Each area beside its Element, level with its name (Dec 3, 2026); a tall area pushes the next one down rather than
  // over it. An area you moved stays where you put it (Diego, Oct 23, 2026: "when I regenerate one of the two their
  // position changes and they are close again").
  // skip: sheets a drag is moving right now (they go where the pointer takes them)
  // the sections: each Element's area right under it, then the sections pushed apart so none overlaps another (a
  // section grown by a Generate or by its corner handles, a dropped one, the boards laid out before Dec 4 with the areas
  // beside): a section below another one it touches moves down, the ones below it follow
  const AREA_LABEL_MAX = 2.5, AREA_LABEL_GAP = 4;   // the area label's largest scale (fvs.css) and its margin (--space-1)
  const AREA_GAP = 64, SEC_GAP = 160, SEC_PAD = 40, TITLE_GAP = 8;   // board units: Element → its area, between sections (title included), the frame's margin, the title's gap above the frame at zoom 1 (fvs.css: --space-3, on screen)
  const areaId = e => (e.id === state.activeElement ? 'gallery' : 'gl-' + e.id);
  const sectionSheets = e => ['vw-' + e.id, 'el-' + e.id, areaId(e)].filter(k => G.sheets[k] && !G.sheets[k].el.hidden);
  const padOf = e => Object.assign({ l: 0, t: 0, r: 0, b: 0 }, e.sectionPad);   // the room the corner handles added, past the margin
  const sectionBox = e => {
    // the Views without their name: the name is the section's title, above the frame (CSS)
    const bx = sectionSheets(e).map(k => (k.startsWith('vw-') ? { x: G.sheets[k].p.x, y: G.sheets[k].p.y, w: G.sheets[k].el.offsetWidth, h: G.sheets[k].el.offsetHeight } : sheetBox(G.sheets[k])));
    if (!bx.length) return null;
    const x0 = Math.min(...bx.map(b => b.x)), y0 = Math.min(...bx.map(b => b.y)), p = padOf(e), y = y0 - SEC_PAD - p.t;
    const vs = G.sheets['vw-' + e.id], lab = vs && vs.label;
    if (lab) {
      lab.classList.add('nc-frame__label--title');   // its size, before it is measured
      // the title stands on the frame's top-left corner, wherever the corner handles put it (fvs.css reads these)
      vs.el.style.setProperty('--sec-l', (vs.p.x - (x0 - SEC_PAD - p.l)) + 'px'); vs.el.style.setProperty('--sec-t', (vs.p.y - y) + 'px');
    }
    // t: the top of the title, at its size at zoom 1 (on screen it keeps that size: the spacing never depends on the zoom)
    const t = lab && lab.offsetHeight ? Math.min(y, y - TITLE_GAP - lab.offsetHeight) : y;
    const box = { x: x0 - SEC_PAD - p.l, y, t, r: Math.max(...bx.map(b => b.x + b.w)) + SEC_PAD + p.r, b: Math.max(...bx.map(b => b.y + b.h)) + SEC_PAD + p.b };
    if (vs) vs.el.style.setProperty('--frame-w', (box.r - box.x) + 'px');   // the title never wider than its section (node-canvas.css truncates it: FigJam's)
    return box;
  };
  const shiftSection = (e, dx, dy) => ['vw-' + e.id, 'el-' + e.id, areaId(e)].filter(k => G.sheets[k]).forEach(k => { const sh = G.sheets[k]; placeSheet(G, k, sh.p.x + dx, sh.p.y + dy); G.pos[k] = G.sheets[k].p; });
  function unstack() {
    const list = state.elements.map(e => ({ e, box: sectionBox(e) })).filter(x => x.box).sort((p, q) => p.box.t - q.box.t || p.box.x - q.box.x);
    let moved = false;
    list.forEach((s, i) => {
      for (let j = 0; j < i; j++) {
        const t = list[j].box, b = s.box;
        if (b.x >= t.r + SEC_GAP / 2 || b.r <= t.x - SEC_GAP / 2 || b.t >= t.b + SEC_GAP / 2) continue;   // apart (half the gap is enough to read as two)
        const dy = t.b + SEC_GAP - b.t;
        shiftSection(s.e, 0, dy); s.box = sectionBox(s.e); moved = true;
      }
    });
    return moved;
  }
  // The section frames (FigJam's sections, Dec 4, 2026): one per Element, under its sheets, drawn wherever the rings are
  // (G.onRings — a drag frame, the arrows, a selection, a layout). The frame itself is never picked (a press goes through
  // to the board). Its title is the Views' label (a pill above the frame, CSS); right of it, the colour dot opens six
  // chips (White + five light tints). Selected, the frame turns blue and shows four corner handles that make it bigger
  // (never smaller than what it holds). Colour and size are the Element's own (e.sectionColor, e.sectionPad), saved with it.
  const SECTION_COLOURS = [['white', 'White'], ['lilac', 'Lilac'], ['yellow', 'Yellow'], ['mint', 'Mint'], ['blue', 'Blue'], ['pink', 'Pink']];
  const colourName = key => (SECTION_COLOURS.find(c => c[0] === key) || SECTION_COLOURS[0])[1];
  const secLayer = el('div', 'fvs-board-sections');
  G.board.prepend(secLayer);
  // the corner handles lie over the sheets (zoomed out, a neighbour's title must not cover them): a second layer, last
  // on the board, with one box per section the frame's size
  const handleLayer = el('div', 'fvs-board-sections fvs-board-handles');
  G.board.append(handleLayer);
  const secFrames = new Map();   // element id → frame
  const zoomOf = () => parseFloat(G.stage.style.getPropertyValue('--nc-zoom')) || 1;
  function frameFor(e) {
    let f = secFrames.get(e.id);
    if (f) return f;
    f = el('div', 'nc-frame nc-frame--filled fvs-board-section');
    f.dataset.el = e.id;
    // the colour: a dot right of the title, its chips in a flyout (a radiogroup)
    const wrap = el('div', 'org-popover-wrap fvs-section-colour');
    const btn = el('button', 'fvs-section-colour__btn', { type: 'button' });
    btn.innerHTML = '<span class="fvs-section-dot" data-theme="light" aria-hidden="true"></span>';   // the swatch: the section's light colour in both themes
    const pop = el('div', 'fvs-flyout fvs-section-colour__pop');
    pop.innerHTML = '<div class="fvs-section-chips" role="radiogroup" aria-label="Section colour">' + SECTION_COLOURS.map(([k, n]) => `<button type="button" class="fvs-flyout__tool fvs-flyout__tool--icon fvs-section-chip" role="radio" aria-checked="false" data-section-colour="${k}" aria-label="${n}"><span class="fvs-section-dot" data-theme="light" aria-hidden="true"></span></button>`).join('') + '</div>';
    wrap.append(btn, pop);
    const popover = Organica.popover(btn, pop);
    wrap.addEventListener('pointerdown', ev => ev.stopPropagation());   // never a board press (marquee, deselect)
    pop.addEventListener('click', ev => {
      const b = ev.target.closest('[role="radio"]'), x = state.elements.find(y => y.id === f.dataset.el);
      if (!b || !x) return;
      ev.stopPropagation();
      boardPushUndo();
      if (b.dataset.sectionColour === 'white') delete x.sectionColor; else x.sectionColor = b.dataset.sectionColour;   // white = absent
      writeElements(); drawSections();
      popover.close();
    });
    // the corner handles (FigJam's): shown while the section is selected
    const handles = ['nw', 'ne', 'sw', 'se'].map(c => {
      const h = el('div', 'fvs-section-handle fvs-section-handle--' + c);
      h.dataset.corner = c;
      h.addEventListener('pointerdown', ev => resizeSection(ev, f.dataset.el, c));
      return h;
    });
    const hf = el('div', 'fvs-board-section-handles');
    hf.dataset.theme = 'light';   // the handles black on white over the light section, in dark too (O-129 c)
    hf.append(...handles); handleLayer.append(hf); f._hf = hf;
    f.append(wrap);
    f._colour = wrap;
    secLayer.append(f); secFrames.set(e.id, f);
    return f;
  }
  // a corner drag: the room past the content grows on the dragged sides, never below zero (never smaller than it holds)
  function resizeSection(ev, id, corner) {
    const e = state.elements.find(x => x.id === id);
    if (!e || ev.button !== 0) return;
    ev.stopPropagation(); ev.preventDefault();
    const h = ev.currentTarget, z = zoomOf(), p0 = padOf(e), x0 = ev.clientX, y0 = ev.clientY;
    let moved = false;
    h.setPointerCapture(ev.pointerId);
    const mv = m => {
      const dx = (m.clientX - x0) / z, dy = (m.clientY - y0) / z;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 2) return;
      if (!moved) { boardPushUndo(); moved = true; }
      const p = { ...p0 };
      if (corner[1] === 'w') p.l = Math.max(0, p0.l - dx); else p.r = Math.max(0, p0.r + dx);
      if (corner[0] === 'n') p.t = Math.max(0, p0.t - dy); else p.b = Math.max(0, p0.b + dy);
      const r = v => Math.round(v);
      e.sectionPad = { l: r(p.l), t: r(p.t), r: r(p.r), b: r(p.b) };
      if (!e.sectionPad.l && !e.sectionPad.t && !e.sectionPad.r && !e.sectionPad.b) delete e.sectionPad;
      drawSections();
    };
    const up = () => {
      h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      if (moved) { writeElements(); layoutAreas(); }
    };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }
  // What sits on a section reads as on a light work surface in both themes (O-129 a, Diego, Dec 10, 2026 — a section is
  // white / a light tint in dark too): the Views' and the Components area's body and the area's own label (Generated
  // components) are a light island in the section's colour (the same colour as the frame under them, so nothing changes to
  // the eye, but their text is measured on what it stands on) while the sections show; the title pill and its colour dot
  // stand on the board above the frame and follow the theme. The Element's own sheet keeps its page.
  const SEC_PARTS = ':scope > .fvs-board-sheet__body, :scope > .fvs-board-sheet__label:not(.nc-frame__label--title)';
  function sectionSurface(sh, key) {
    sh.el.querySelectorAll(SEC_PARTS).forEach(n => {
      if (key) { if (n.dataset.theme !== 'light') n.dataset.theme = 'light'; if (n.dataset.sectionColour !== key) n.dataset.sectionColour = key; n.classList.add('fvs-on-section'); }
      else if (n.classList.contains('fvs-on-section')) { delete n.dataset.theme; delete n.dataset.sectionColour; n.classList.remove('fvs-on-section'); }
    });
  }
  function drawSections() {
    const on = G.stage.offsetParent && !G.single;
    secLayer.hidden = !on; handleLayer.hidden = !on;
    if (!on) { Object.values(G.sheets).forEach(sh => sh && sh.el && sectionSurface(sh, null)); return; }
    const ids = new Set(state.elements.map(e => e.id)), z = zoomOf();
    secFrames.forEach((f, id) => { if (!ids.has(id)) { f.remove(); f._colour.remove(); f._hf.remove(); secFrames.delete(id); } });
    handleLayer.hidden = false;
    if (handleLayer !== G.board.lastElementChild) G.board.append(handleLayer);   // sheets added since: back on top
    state.elements.forEach(e => {
      const box = sectionBox(e);
      if (!box) return;
      const f = frameFor(e), name = e.name || 'Element', key = e.sectionColor || 'white';
      const picked = ['vw-' + e.id, 'el-' + e.id, areaId(e)].some(k => G.selected.has(k));
      f.dataset.sectionColour = key; f._colour.dataset.sectionColour = key;   // the dot shows the section's colour
      sectionSheets(e).forEach(k => { if (!k.startsWith('el-')) sectionSurface(G.sheets[k], key); });
      f.classList.toggle('is-active', e.id === state.activeElement); f.classList.toggle('is-selected', picked);
      f.style.translate = `${box.x}px ${box.y}px`; f.style.width = (box.r - box.x) + 'px'; f.style.height = (box.b - box.y) + 'px';
      f._hf.classList.toggle('is-selected', picked); f._hf.style.cssText = `translate: ${box.x}px ${box.y}px; width: ${box.r - box.x}px; height: ${box.b - box.y}px`;
      const btn = f._colour.querySelector('.fvs-section-colour__btn');
      btn.setAttribute('aria-label', `Section colour: ${colourName(key)} — ${name}`);
      f._colour.querySelectorAll('[role="radio"]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.sectionColour === key)));
      // the dot sits at the right end of the title pill: where the label stands now, in the frame's units
      const vs = G.sheets['vw-' + e.id], lab = vs && vs.label;
      if (lab) {
        lab.classList.add('nc-frame__label--title');
        const wrap = f._colour;
        if (wrap.parentNode !== vs.el) vs.el.append(wrap);   // in the Views sheet, so it paints over the title (the frames lie under every sheet)
        const lr = lab.getBoundingClientRect(), vr = vs.el.getBoundingClientRect();
        wrap.hidden = !lr.width;
        wrap.style.left = (lr.right - vr.left) / z + 'px'; wrap.style.top = (lr.top + lr.height / 2 - vr.top) / z + 'px';
      }
    });
  }
  G.onRings = drawSections;
  G.onBoard = () => layoutAreas();   // leaving a single view: unstack what was laid out while the board was hidden
  let secRaf = 0;   // the titles keep their size on screen, so a zoom moves the dot at their right end: redrawn once per frame
  G.onZoom = () => { cancelAnimationFrame(secRaf); secRaf = requestAnimationFrame(drawSections); };
  ctrl('btn-element-tidy').innerHTML = Organica.icons.get('tidy');
  ctrl('btn-element-tidy').addEventListener('click', tidyUp);
  // Tidy up (FigJam's): the sections in a grid, in reading order of where they stand now — as many columns as rows,
  // each column as wide as its widest section, each row as tall as its tallest (a section keeps the size it was given)
  function tidyUp() {
    boardPushUndo();
    const list = state.elements.map(e => ({ e, box: sectionBox(e) })).filter(x => x.box).sort((p, q) => p.box.t - q.box.t || p.box.x - q.box.x);
    if (!list.length) return;
    const cols = Math.ceil(Math.sqrt(list.length)), x0 = Math.min(...list.map(x => x.box.x)), y0 = Math.min(...list.map(x => x.box.t));
    const colW = [...Array(cols)].map((_, c) => Math.max(...list.filter((_, i) => i % cols === c).map(x => x.box.r - x.box.x)));
    let y = y0;
    for (let r = 0; r * cols < list.length; r++) {
      const row = list.slice(r * cols, r * cols + cols);
      let x = x0;
      row.forEach((s, c) => { shiftSection(s.e, x - s.box.x, y - s.box.t); x += colW[c] + SEC_GAP; });
      y += Math.max(...row.map(s => s.box.b - s.box.t)) + SEC_GAP;
    }
    G.save(); layoutAreas(); requestAnimationFrame(() => G.fit());
  }
  // a sheet that grows after its layout (an area's thumbnails drawn, a Generate, a Rectangle's new box) lays the
  // sections out again, so none is left overlapping another (seen on a reload, Dec 4, 2026) — never during a drag
  let roRaf = 0;
  const sizeWatch = new ResizeObserver(() => {
    cancelAnimationFrame(roRaf);
    roRaf = requestAnimationFrame(() => { if (G.stage.offsetParent && !G.single && !G.stage.classList.contains('nc-stage--dragging')) layoutAreas(); });
  });
  function layoutAreas(skip) {
    Object.values(G.sheets).forEach(sh => sizeWatch.observe(sh.el));
    G.carry = {};
    state.elements.forEach(e => {
      const sid = areaId(e), sh = G.sheets[sid], es = G.sheets['el-' + e.id];
      if (!sh || !es) return;
      G.carry['el-' + e.id] = [sid]; G.carry['vw-' + e.id] = [sid]; G.carry[sid] = ['el-' + e.id, 'vw-' + e.id];
      if (skip && skip.has(sid)) return;
      // its label above it, room for it at its largest (it grows as you zoom out, up to AREA_LABEL_MAX — fvs.css): the
      // same place at every zoom, never under the Element (Diego, Dec 4, 2026: the label over the Element zoomed out)
      const lh = sh.label ? (sh.label.offsetHeight + AREA_LABEL_GAP) * AREA_LABEL_MAX : 0;
      placeSheet(G, sid, es.p.x, es.p.y + es.el.offsetHeight + AREA_GAP / 2 + lh);
    });
    if (!skip && G.stage.offsetParent && unstack()) G.save();   // measured only while the board shows
    drawRings(G);
  }
  // After a Generate that changes the count a lot, the board frames the new list (Diego, Oct 15, 2026: "fai il fit
  // automatico" — 2,048 Components no longer fit the old view). Only when the count changed and the area grew or
  // shrank past 1.25× in width or height: a Palette edit, a selection or a save never moves the view.
  let lastGal = null;
  function fitIfRegrown() {
    const sh = G.sheets.gallery;
    if (!sh || !sh.el.offsetParent || G.single) return;
    const now = { n: state.components.length, w: sh.el.offsetWidth, h: sh.el.offsetHeight };
    const prev = lastGal, generated = rt.galleryGenerated; lastGal = now; rt.galleryGenerated = false;
    // only after a Generate: switching the edited Element swaps the live list too, and the view must stay under the click
    if (!generated || !prev || prev.n === now.n || !now.n) return;
    const far = (a, b) => Math.max(a, b) / Math.max(1, Math.min(a, b)) > 1.25;
    if (far(prev.w, now.w) || far(prev.h, now.h)) G.fitFocus();
  }
  // the Element thumbnails: a double-click (or Enter) edits that Element on the Element board
  G.board.addEventListener('mousedown', ev => {
    if (ev.detail !== 2 || ev.button !== 0) return;
    const box = ev.target.closest('.fvs-board-gallery__el-box');
    if (!box) return;
    ev.preventDefault();
    const sheet = box.closest('[data-sheet]'), sid = sheet && sheet.dataset.sheet;
    goToElement(sid === 'gallery' ? state.activeElement : sid.slice(3));
  });
  G.board.addEventListener('keydown', ev => {
    const box = (ev.key === 'Enter' || ev.key === ' ') && ev.target.closest && ev.target.closest('.fvs-board-gallery__el-box');
    if (!box) return;
    ev.preventDefault();
    const sid = box.closest('[data-sheet]').dataset.sheet;
    goToElement(sid === 'gallery' ? state.activeElement : sid.slice(3));
  });

  // Clear board: every Element's generated components go (Diego, Oct 11: "keep clear board (all)"); one undo step
  // brings them all back (06-component-ui.js undoComponents → restoreGalleries)
  const clearBtn = ctrl('btn-board-clear-component');
  const anyGenerated = () => state.components.length > 0 || state.elements.some(e => e.id !== state.activeElement && (!hasOwnSet(e) || e.gallery.components.length));
  // every redraw of the edited Element's Components: kept on it (saved a moment later), the areas brought up to date
  let saveT = 0;
  galleryDrawn = () => { clearBtn.disabled = !anyGenerated(); syncSheets(); clearTimeout(saveT); saveT = setTimeout(() => elementSaveNow(), 300); };
  clearBtn.addEventListener('click', () => {
    if (state.componentEditMode) exitComponentEditMode();
    const act = state.activeElement, cleared = { components: [], selectedId: null, explicit: false, auto: false, sig: null };
    pushUndoEntry({ all: state.elements.map(e => ({ id: e.id, gallery: e.id === act ? liveGallery() : (e.gallery ? clone(e.gallery) : null) })) });
    state.elements.forEach(e => { e.gallery = clone(cleared); });
    applyGallery(cleared);
    renderGallery(); elementSaveNow();
  });
  restoreGalleries = all => {
    all.forEach(r => { const e = state.elements.find(x => x.id === r.id); if (e) e.gallery = r.gallery ? clone(r.gallery) : undefined; });
    const cur = state.elements.find(e => e.id === state.activeElement);
    applyGallery(cur && cur.gallery);
    renderGallery(); elementSaveNow();
  };
  galleryDrawn();
}
// Choose content for Component cells: the Seed types (on this Component's own Element) and Empty (= its default).
// A Component in a Component cell does not exist: the overlay shows its Seeds only (seedsOnly).
function openChooseForCells() {
  rt.contentFilter = 'all'; syncContentFilter();
  openCellContentOverlay({
    seedsOnly: true,
    count: () => rt.cePicked.size,
    apply(patch) {
      ceSnapshot();
      rt.cePicked.forEach(i => {
        const c = state.componentEditCells[i];
        if (!c || c.locked) return;
        const p = typeof patch === 'function' ? patch(c) : patch;
        if (p.source === 'empty') { c.empty = true; delete c.content; delete c.partInks; return; }
        delete c.empty;
        if (p.source === 'seed') {   // an Element tile carries its settings; a plain Seed type takes the defaults
          const seedParams = p.seedParams ? clone(p.seedParams) : { ...state.componentEditDefaultSeed, ...SYMBOL_SEED_DEFAULTS, type: p.seedType };
          if (!p.seedParams) { delete seedParams.parts; delete seedParams.layers; }
          c.content = { source: 'seed', seedType: p.seedType, seedParams, appearance: state.componentEditDefaultAppearance };
        }
        // a plain Seed tile keeps the cell's turn (the rule's, or the one set by hand); an Element tile is a state of it
        if (p.seedParams) {
          if ('rotation' in p) c.rotation = p.rotation || 0;
          if ('flipH' in p) c.flipH = !!p.flipH;
          if ('flipV' in p) c.flipV = !!p.flipV;
        }
      });
      renderComponentEditCanvas(); syncCeCellProps();
    },
    done() {},
  });
}

// ── Component Edit — the cells by hand, Symbol's way (Tropism Phase 0, Oct 14, 2026) ──────────────────────────────────
// Symbol's Cell properties block (11-symbol-ui.js cellPropsHTML / syncCellProps / bindCellProps) on the picked cells of
// the edited Component; its Fit / Anchor floatbar group on the picked cells, or every cell when none is picked. A locked
// cell is skipped by every edit but its own Lock. The fields land on the Component's cells (engine/04-appearance.js
// withCellPlace draws them; absent = as before).
const ceCells = () => state.componentEditCells || [];
const cePicked = () => [...rt.cePicked].filter(i => ceCells()[i]);
const ceTargets = () => cePicked();   // Fit / Anchor: the picked cells only — every cell only when every cell is picked (Dec 1, 2026, one rule with the Symbol)
// what the Symbol block reads, from a Component cell
function ceView(c) {
  const sd = state.componentEditDefaultSeed || {};
  return { ...c, source: c.empty ? 'empty' : 'seed', seedType: c.content ? c.content.seedType : sd.type, seedParams: c.content ? c.content.seedParams : undefined };
}
function cePatch(c, patch) {
  const p = typeof patch === 'function' ? patch(ceView(c)) : patch;
  for (const [k, v] of Object.entries(p)) {
    if (k === 'seedType' || k === 'source') continue;
    if (k === 'seedParams') { if (v === undefined) { delete c.content; delete c.empty; } continue; }   // Default = the Component's own Element
    if (v == null || (v === false && k === 'locked')) delete c[k]; else c[k] = v;
  }
}
function ceWrite(indices, patch) {
  ceSnapshot();
  const lockOnly = patch && typeof patch === 'object' && 'locked' in patch;
  indices.forEach(i => { const c = ceCells()[i]; if (c && (!c.locked || lockOnly)) cePatch(c, patch); });
  renderComponentEditCanvas();
}
const CE_CELLS = {
  count: () => rt.cePicked.size,
  first: () => ceView(ceCells()[Math.min(...cePicked())]),
  colors: () => state.colors,
  apply: patch => ceWrite(cePicked(), patch),
  refresh: () => syncCeCellProps(),
  overflow: () => false,
  choose: () => openChooseForCells(),
  editShape: () => editCellShape(),
  lock: true,
  order: d => ceOrder(d),
};
// Bring forward / Send backward (Oct 26, 2026): the picked cells one step over (or under) every other cell — their own
// order (`z`) always wins over Tile › On top (Diego); 0 is stored as nothing. One undo step.
function ceOrder(d) {
  const plan = planCellOrder(ceCells(), new Set(cePicked()), d);
  if (!plan) return;
  ceSnapshot();
  applyCellOrder(ceCells(), plan);
  renderComponentEditCanvas();
  syncCeCellProps();
}
function syncCeOrderUI() {
  const st = cellOrderState(ceCells(), new Set(cePicked()));
  ctrl('ce-btn-cellprop-forward').disabled = !st.forward;   // already over every other cell
  ctrl('ce-btn-cellprop-backward').disabled = !st.backward;
}
ctrl('ce-cell-props').innerHTML = cellPropsHTML('ce-', { component: true });
bindCellProps('ce-', CE_CELLS);
let ceShown = false;   // the section was showing: the panel is brought to its top only when it appears or a pick changes
let ceLastPick = '';
export function syncCeCellProps() {
  const on = !!state.componentEditMode, n = on ? cePicked().length : 0;
  ctrl('ce-cell-section').hidden = !on;
  document.querySelector('.tier-block[data-tier="component"]').classList.toggle('is-ce-editing', on);   // the step's Grid / Transform axes / Rule hide
  const pick = cePicked().join(',');
  if (on && (!ceShown || pick !== ceLastPick)) ctrl('panel').scrollTop = 0;   // the section is the panel's first: a panel scrolled down hid it under the header (Diego, Oct 14)
  ceShown = on; ceLastPick = pick;
  ctrl('fb-ce-place').hidden = !on;
  if (!on) setCeCellFitOpen(false);   // its second layer closes with it
  // the separator has a second writer, 12-shell.js syncStepFocus (the Element step: hidden while the Element is in focus);
  // this one runs in Component Edit only, and leaving it hands the focus to the Components, so the two agree
  ctrl('fb-component-generate').hidden = ctrl('fb-component-generate-sep').hidden = !!(on);   // Generate doesn't apply in Edit
  ctrl('btn-component-view-guides').hidden = !(on && state.cellShape === 'square');   // the track borders exist on square cells
  ctrl('btn-component-view-tile').hidden = !(on && state.cellShape === 'square' && !state.loomGrid);   // Show as tile: square cells, as Tile
  ctrl('btn-component-view-tile').setAttribute('aria-pressed', String(!!rt.ceTileView));
  const gb = ctrl('btn-component-view-guides');   // the guides wait while Show as tile is on (the Element's pattern for an option that does not apply)
  gb.setAttribute('aria-disabled', String(!!rt.ceTileView));
  gb.setAttribute('aria-label', rt.ceTileView ? 'Show guides — off while Show as tile is on' : 'Show guides');
  if (hooks.syncTileFromSelection) hooks.syncTileFromSelection();
  ctrl('btn-component-view-clip').hidden = !on;
  ctrl('btn-component-view-clip').setAttribute('aria-pressed', String(!!state.componentClip));
  if (!on) return;
  ctrl('ce-cell-empty').hidden = n > 0;
  ctrl('ce-cell-props').hidden = n === 0;
  if (n) {
    syncCellProps('ce-', CE_CELLS);
    const f = ceCells()[Math.min(...cePicked())], deg = ((Math.round(f.rotation || 0) + 180) % 360 + 360) % 360 - 180;
    ctrl('ce-rg-cellprop-rotdeg').value = deg; ctrl('ce-v-cellprop-rotdeg').textContent = deg;
    ctrl('ce-btn-cellprop-fliph').setAttribute('aria-pressed', String(!!f.flipH));
    ctrl('ce-btn-cellprop-flipv').setAttribute('aria-pressed', String(!!f.flipV));
    ctrl('ce-row-cellprop-scale').hidden = false;   // Scale always: it scales a Fixed size too (withCellPlace)
    ctrl('ce-row-cellprop-seedparams').hidden = !!(f.empty);
    // Move and order: square cells (as Tile), and not on empty cells only
    const sq = state.cellShape === 'square' && !state.loomGrid, drawn = cePicked().some(i => !ceCells()[i].empty);
    ['move-x', 'move-y', 'order'].forEach(k => { ctrl('ce-row-cellprop-' + k).hidden = !(sq && drawn); });
    syncCeOrderUI();
  }
  syncCeFitAnchor();
}
// Fit and Anchor (the floatbar): the shared value of the target cells pressed / shown, the label names the target
const CE_FITS = ['contain', 'fill', 'cover', 'fixed'];
function syncCeFitAnchor() {
  const t = ceTargets().map(i => ceCells()[i]).filter(c => !c.empty), n = rt.cePicked.size;
  const none = !t.length, why = n ? ' — nothing to fit (empty)' : ' — select cells first (⌘A selects every cell)', lab = name => (n ? `${name} · ${n} selected cell${n === 1 ? '' : 's'}` : name) + (none ? why : '');
  const shared = fn => (t.length && t.every(c => fn(c) === fn(t[0])) ? fn(t[0]) : null);
  const fit = shared(c => c.fitMode || 'contain'), ax = shared(c => c.anchorX || 0), ay = shared(c => c.anchorY || 0);
  CE_FITS.forEach(f => {
    const b = ctrl('btn-ce-fit-' + f);
    b.setAttribute('aria-pressed', String(fit === f));
    b.setAttribute('aria-label', lab(b.dataset.fitName));
    setOff(b, none, !n);
  });
  ctrl('btn-ce-anchor').setAttribute('aria-label', lab('Anchor'));
  setOff(ctrl('btn-ce-anchor'), none, !n);
  ctrl('ce-anchor-grid').querySelectorAll('.fvs-flyout__tool').forEach(b => { b.dataset.on = String(ax != null && ay != null && +b.dataset.ax === ax && +b.dataset.ay === ay); });
  const mark = ax != null && ay != null ? `<circle cx="${8 + ax * 3}" cy="${8 + ay * 3}" r="1.5" fill="currentColor"/>` : '<path d="M6 8h4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>';
  ctrl('ico-ce-anchor').innerHTML = '<rect x="2.5" y="2.5" width="11" height="11" rx="1" stroke="currentColor" stroke-width="1.3"/>' + mark;
}
CE_FITS.forEach(f => ctrl('btn-ce-fit-' + f).addEventListener('click', () => {
  // Fixed starts at the size the cell is now: the median cell's size of the edited grid
  const sizes = buildComponentItems({ cells: ceCells() }, state.componentEditGrid).map(it => it.cellSize).sort((a, b) => a - b);
  const patch = { fitMode: f };
  if (f === 'fixed') patch.fixedSize = Math.round(sizes[sizes.length >> 1] || 100);
  if (f === 'cover') patch.coverAxis = 'auto';
  ceWrite(ceTargets(), patch);
  syncCeCellProps();
}));
guardOff(ctrl('btn-ce-anchor'));   // before the popover's own click (capture)
rt.ceAnchorPopover = Organica.popover(ctrl('btn-ce-anchor'), ctrl('ce-anchor-popover'));
// Cell fit (Dec 10, 2026 — Diego, O-128 b): Component Edit's Fit buttons + Anchor are a second layer over one button, as
// Roots symbols' (12-shell.js setCellFitOpen) — a disclosure open until the same button is pressed again; closing it
// closes Anchor's flyout too.
export function setCeCellFitOpen(open) {
  ctrl('btn-ce-cellfit').setAttribute('aria-expanded', String(open));
  ctrl('ce-cellfit-layer').dataset.open = String(open);
  if (!open && rt.ceAnchorPopover) rt.ceAnchorPopover.close();
}
ctrl('btn-ce-cellfit').addEventListener('click', e => setCeCellFitOpen(e.currentTarget.getAttribute('aria-expanded') !== 'true'));
ctrl('ce-anchor-grid').innerHTML = ANCHOR_POSITIONS.map(([ax, ay]) =>
  `<button type="button" class="fvs-flyout__tool" data-on="false" data-ax="${ax}" data-ay="${ay}" aria-label="Anchor ${ax < 0 ? 'left' : ax > 0 ? 'right' : 'centre'} ${ay < 0 ? 'top' : ay > 0 ? 'bottom' : 'middle'}"><span></span></button>`).join('');
ctrl('ce-anchor-grid').querySelectorAll('.fvs-flyout__tool').forEach(btn => btn.addEventListener('click', () => {
  ceWrite(ceTargets(), { anchorX: +btn.dataset.ax, anchorY: +btn.dataset.ay });
  syncCeCellProps();
  setTimeout(() => { rt.ceAnchorPopover.close(); ctrl('btn-ce-anchor').focus(); }, 220);
}));

// ── Symbol board ────────────────────────────────────────────────────────────────────────────────────────
// Several Symbols (Diego, Oct 27, 2026: "creazione di più board symbol come abbiamo in element"), as the Element board:
// a column of sheets, the one being edited is the live #board-symbol, the others are drawn from their snapshot; a click on
// one edits it; New symbol under the lowest; Delete on a selected sheet (never the last), Undo brings it back. Each keeps
// its own grid, cells, Palette, rule, clip and overlap (`work`); Variations sits beside the edited one (it is its Suggest).
function mountSymbolBoard() {
  const B = makeBoard('symbol');
  const SW = 900, GAP = 240, VX = 980;   // board units: a Symbol's sheet, the room between Symbols, Variations to its right
  const liveSheet = ctrl('board-symbol'), liveLabel = liveSheet.querySelector('.fvs-board-sheet__label');
  liveSheet.classList.add('fvs-board-symbol-sheet');
  B.onZoom = () => { cancelAnimationFrame(B.labelsRaf); B.labelsRaf = requestAnimationFrame(() => { if (state.activeTier === 'symbol') renderTrackLabelsOverlay(); }); if (hooks.placeSelBar) hooks.placeSelBar(); };   // the % labels are measured on screen

  // The Symbols are kept across reloads (Diego, Oct 11, 2026 — one working Symbol then): one row per Symbol
  // ({name, custom, work, n}) + 'board' ({active}), in the user's account (Organica.store, signed out = this browser's cache).
  // `current` — the single working Symbol before Oct 27, 2026 — is read forward once, and kept as the edited one's copy.
  const WORK = projectStore('fvs-symbol-work');   // per Project since Nov 26, 2026 (project.js)
  const BOARD_ROW = 'board', LEGACY = 'current';
  const workOf = () => {
    const e = buildSymbolLibraryEntry();
    if (!e) return null;
    ['colors', 'colorRule', 'paperColor', 'appearance', 'savedAt'].forEach(k => delete e[k]);
    if (state.symbolSlotDefault) e.slotDefault = true;
    e.palette = state.activeTier === 'symbol' ? { ...livePaletteWithGround(), own: !!(state.symbolPalette && state.symbolPalette.own) || paletteKey(livePaletteWithGround()) !== symbolPaletteIn } : state.symbolPalette;   // the Symbol's own Palette (Oct 26, 2026)
    return JSON.parse(JSON.stringify(e));
  };
  const newId = () => 's' + Date.now().toString(36) + Math.floor(Math.random() * 36 ** 3).toString(36);
  const find = id => state.symbols.find(s => s.id === id);
  const active = () => state.activeSymbol;
  const sheetId = id => 'sy-' + id;
  const nextName = () => { const used = new Set(state.symbols.map(s => s.name)); let n = state.symbols.length + 1; while (used.has('Symbol ' + n)) n++; return 'Symbol ' + n; };
  function readSymbols() {
    const obj = WORK.read() || {};
    let items = Object.entries(obj).filter(([k, v]) => k !== BOARD_ROW && k !== LEGACY && v && v.work && v.work.gridModel)
      .map(([id, v]) => ({ id, name: v.name, custom: !!v.custom, work: v.work, n: v.n || 0, ...(v.from ? { from: v.from } : {}), ...(v.saved ? { saved: v.saved } : {}) })).sort((a, b) => a.n - b.n);
    let act = obj[BOARD_ROW] && obj[BOARD_ROW].active;
    if (!items.length && obj[LEGACY] && obj[LEGACY].gridModel) { items = [{ id: 's-current', name: 'Symbol 1', custom: false, work: obj[LEGACY] }]; act = items[0].id; }
    items.forEach(s => { delete s.n; });
    return { items, active: act };
  }
  // not while the Figure step is open (its sandbox): after a Figure visit the snapshot stays pending until Element / Component,
  // but back on the Symbol step its edits are kept again (found Oct 29, 2026 — they were lost until then)
  const snap = () => { const s = find(active()); if (s && state.activeTier !== 'figure') { const w = workOf(); if (w) s.work = w; } };
  function save() {
    const obj = {};
    state.symbols.forEach((s, i) => { if (s.work && !s.draft) obj[s.id] = { name: s.name, custom: !!s.custom, work: s.work, n: i, ...(s.from ? { from: s.from } : {}), ...(s.saved ? { saved: s.saved } : {}) }; });   // a draft is not kept
    const act = find(active()), kept = act && act.draft ? (find(act.from && act.from.symbolId) || state.symbols.find(x => !x.draft)) : act;
    obj[BOARD_ROW] = { active: kept ? kept.id : active() };
    const a = kept; if (a && a.work) obj[LEGACY] = a.work;   // the single Symbol an older page reads
    try { WORK.write(obj); } catch (err) {}
    const real = state.symbols.filter(x => !x.draft), ns = real.length, comps = symbolUses(real), sels = elementUses(real.map(x => x.work)); touchProject(r => ({ counts: { ...(r.counts || {}), symbols: ns }, uses: { ...(r.uses || {}), components: comps, symbolElements: sels } }));
    // the home's card: the edited Symbol, else the edited Element as its board draws it (Projects, Nov 26, 2026)
    projectThumb = () => { const s = (find(active()) && !find(active()).draft ? find(active()) : null) || state.symbols.find(x => !x.draft && x.work); return s && s.work ? drawn(s) : liveElementSvg(); };
    saveThumb(projectThumb);
    if (state.symbols.some(x => x.from)) relabel();   // a mother changed: its children's link reads "an earlier"
    syncFigureTab();   // a Symbol added, emptied or deleted: the Figure step opens or closes
  }
  const saveWork = () => { snap(); save(); };
  let saveT = 0;
  symbolDrawn = () => { clearTimeout(saveT); saveT = setTimeout(saveWork, 600); syncSymbolPaletteHint(); editLater(); };   // a Palette change on the Symbol redraws it: the hint follows (saveWork → save: the Figure step's tab follows too)
  window.addEventListener('pagehide', () => { clearTimeout(saveT); saveWork(); });
  // the edited Element's Palette — what a Symbol not changed on the Symbol step draws with
  const elementPalette = () => { const e = state.elements.find(x => x.id === state.activeElement); return { ...(e && e.palette ? e.palette : DEFAULT_PALETTE), ground: e && e.app ? e.app.ground || null : null }; };
  function applyWork(w) {
    state.symbolPalette = w.palette || null; state.symbolSlotDefault = !!w.slotDefault;
    if (state.activeTier === 'symbol') {   // the panel's Palette is the Symbol's: its own, else the edited Element's
      const p = w.palette && w.palette.own ? w.palette : slotPalette(elementPalette(), w.slotDefault);
      applyPalette(p); showGroundControls(p.ground || null); symbolPaletteIn = paletteKey(p);
    }
    state.symbolGrid = Organica.loadLoomGrid(w.gridModel);
    const cv = symbolCanvasOf(state.symbolGrid);
    if (cv) applySymbolCanvasToUI(cv);
    if (w.pool) { state.symbolPool = w.pool.map(p => ({ ...p })); renderSymbolPool(); }
    if (w.arrange) { ctrl('sel-sym-arrange').value = w.arrange.rule; ctrl('sel-sym-arrange-fit').value = w.arrange.fit; ctrl('num-symbol-seed').value = w.arrange.seed; }
    state.symbolCells = (w.cells || []).map(c => withPlacementDefaults({ ...c }));
    state.symbolSelection.clear();
    state.symbolZones = w.zones ? JSON.parse(JSON.stringify(w.zones)) : []; state.selPick = null; state.selOpen = false; state.selDraft = null;
    state.symbolClipEnabled = w.clipEnabled !== false;
    if (hooks.syncSymbolViewUI) hooks.syncSymbolViewUI();
    state.symbolOverlap = { amount: 0, blend: 'under', drawnBy: 'nearest', ...(w.overlap || {}) };
    syncOverlapSection();
    if (w.rule) applyRuleState(w.rule);
    if (state.activeTier === 'symbol') { onAppearanceChange(); renderSymbol(); }
  }
  // another Symbol, drawn from its snapshot with its own Palette
  const drawn = s => {
    const w = s.work, p = w.palette && w.palette.own ? w.palette : (w.palette || slotPalette(elementPalette(), w.slotDefault));
    try {
      return symbolEntryThumbSVG({ gridModel: w.gridModel, cells: (w.cells || []).map(c => withPlacementDefaults({ ...c })), colors: p.colors, colorRule: p.colorRule, paperColor: p.paperColor,
        clipEnabled: w.clipEnabled, overlap: w.overlap, appearance: { ...getElementAppearance(), ground: p.ground || null } });
    } catch (err) { return ''; }
  };
  const nameLabel = id => B.sheets[sheetId(id)] && B.sheets[sheetId(id)].label;
  // the link a Symbol made from a variation keeps (Oct 30, 2026 — independent, with a link): its mother by id, the variation,
  // and a fingerprint of the mother as it was, so a later change to the mother reads "an earlier"
  const fingerprint = w => { const t = JSON.stringify([w && w.gridModel, w && w.cells, w && w.palette, w && w.zones]); let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  function fromWords(s) {
    const f = s.from; if (!f) return '';
    const m = find(f.symbolId), was = m ? m.name : f.name, v = 'variation ' + f.slot;
    const where = !m ? `${was} (deleted) · ${v}` : fingerprint(m.work) !== f.hash ? `an earlier ${was} · ${v}` : `${was} · ${v}`;
    return (s.draft ? 'Draft from ' : 'From ') + where;
  }
  function relabel() {
    state.symbols.forEach(s => {
      const sh = B.sheets[sheetId(s.id)], lab = nameLabel(s.id);
      if (!sh || !lab || lab.querySelector('input')) return;
      const on = s.id === active();
      sh.el.classList.toggle('is-active', on && state.symbols.length > 1);
      lab.textContent = s.name;
      const fromLine = fromWords(s);   // a Symbol made from a Figure's variation: where it came from (a draft until its first edit) — in the name too (REVIEW Oct 30)
      lab.setAttribute('aria-label', s.name + (on && state.symbols.length > 1 ? ' · editing' : '') + (fromLine ? ' · ' + fromLine : '') + ' — drag to move, double-click to rename');
      if (on && state.symbols.length > 1) lab.append(el('span', 'fvs-board-sheet__state', { textContent: ' · editing' }));
      if (fromLine) lab.append(el('span', 'fvs-board-sheet__state', { textContent: ' · ' + fromLine }));
      const body = !on && sh.el.querySelector('.fvs-board-symbol--static');
      if (body) body.setAttribute('aria-label', s.name + ' — click or press Enter to edit');
    });
  }
  function rename(id) {
    const s = find(id), lab = nameLabel(id);
    if (!s || !lab || lab.querySelector('input')) return;
    const inp = el('input', 'nc-frame__input fvs-board-sheet__input', { type: 'text', value: s.name });
    const fit = () => { inp.size = Math.max(16, inp.value.length + 2); }; fit(); inp.addEventListener('input', fit);   // the field as wide as the name
    inp.setAttribute('aria-label', 'Symbol name');
    lab.textContent = ''; lab.append(inp); inp.focus(); inp.select();
    let done = false;
    const end = keep => {
      if (done) return; done = true;
      const v = inp.value.trim();
      if (keep && v) { s.name = v; s.custom = true; }
      inp.remove(); relabel(); save(); lab.focus();
    };
    inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') end(true); if (ev.key === 'Escape') end(false); });
    inp.addEventListener('pointerdown', ev => ev.stopPropagation());
    inp.addEventListener('blur', () => end(true));
  }
  const wireName = (lab, id) => {
    lab.addEventListener('dblclick', ev => { ev.preventDefault(); rename(id()); });
    lab.addEventListener('keydown', ev => { if (ev.key === 'F2' && !lab.querySelector('input')) { ev.preventDefault(); rename(id()); } });
  };
  const posOf = id => ({ ...B.sheets[sheetId(id)].p });
  const pin = (id, x, y) => { placeSheet(B, sheetId(id), x, y); B.pos[sheetId(id)] = B.sheets[sheetId(id)].p; };
  const placeVariations = () => { if (B.sheets.variations && B.sheets[sheetId(active())]) { const p = posOf(active()); placeSheet(B, 'variations', p.x + VX, p.y); } };
  // a Symbol's name is the Element board's title pill (Diego, Dec 4, 2026: "allinea il title del symbol a quello usato in
  // element") — the same size on screen at any zoom, above the sheet's top-left corner (fvs.css); Variations keeps its label
  const asTitle = id => { const lab = nameLabel(id); if (lab) lab.classList.add('nc-frame__label--title'); };
  function placeLive(s, x, y) { addSheet(B, sheetId(s.id), s.name, x, y, liveSheet); asTitle(s.id); pin(s.id, x, y); }
  function mountStatic(s, x, y) {
    const body = el('div', 'fvs-board-symbol fvs-board-symbol--static');
    body.innerHTML = drawn(s);
    const sh = addSheet(B, sheetId(s.id), s.name, x, y, body);
    sh.classList.add('fvs-board-symbol-sheet');
    asTitle(s.id);
    wireName(B.sheets[sheetId(s.id)].label, () => s.id);
    pin(s.id, x, y);
    body.addEventListener('pointerdown', ev => { if (ev.button === 0 && !isPanKey(ev)) selectSheets(B, [sheetId(s.id)]); });
    body.addEventListener('click', ev => { ev.stopPropagation(); activate(s.id); });
    body.setAttribute('role', 'button'); body.tabIndex = 0;   // the keyboard's way to edit another Symbol (Enter / Space)
    body.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === body) { ev.preventDefault(); activate(s.id); } });
  }
  const lowestId = () => state.symbols.filter(s => B.sheets[sheetId(s.id)]).reduce((a, b) => (posOf(b.id).y > posOf(a.id).y ? b : a)).id;
  // where a new Symbol goes: under the lowest one (the New symbol sheet stood there until Dec 3, 2026 — Diego: a Symbol is
  // added only with the floatbar's +)
  const belowLowest = () => { const p = posOf(lowestId()); return { x: p.x, y: p.y + SW + GAP }; };
  function activate(id, keepVariations) {
    if (id === active() || !find(id)) return;
    clearTimeout(saveT); snap();
    const left = find(active()), leftDraft = left && left.draft ? left : null;
    const prev = find(active()), next = find(id), pp = posOf(prev.id), np = posOf(next.id);
    removeSheet(B, sheetId(next.id));          // its drawing goes: the live sheet takes its place
    removeSheet(B, sheetId(prev.id), true);    // the live sheet leaves the Symbol it showed (kept in the page)
    state.activeSymbol = id;
    placeLive(next, np.x, np.y);
    mountStatic(prev, pp.x, pp.y);
    if (!keepVariations) { state.symbolSuggestions = []; renderSuggestGallery(); }   // the variations were the other Symbol's
    applyWork(next.work);
    placeVariations(); selectSheets(B, [sheetId(id)]);
    if (leftDraft) { state.symbols.splice(state.symbols.indexOf(leftDraft), 1); removeSheet(B, sheetId(leftDraft.id)); delete B.pos[sheetId(leftDraft.id)]; }   // never changed: it goes
    relabel(); save(); B.save(); rebase();
  }
  function add(cells) {
    clearTimeout(saveT); snap();
    const cur = find(active()).work, w = clone(cur);
    if (cells) w.cells = clone(cells);   // a variation, kept as a Symbol of its own (its Palette, grid and rule the edited one's)
    else {
      w.cells = (w.cells || []).map(() => emptySymbolCell());   // the edited Symbol's grid, every cell empty
      w.palette = null;   // the edited Element's Palette, until changed here
      w.slotDefault = true;   // …with its contents in it (Dec 2, 2026)
    }
    const s = { id: newId(), name: nextName(), custom: false, work: w };
    state.symbols.push(s);
    const at = belowLowest();
    mountStatic(s, at.x, at.y);
    activate(s.id, !!cells);   // from a variation: the Variations stay, to keep browsing them
    requestAnimationFrame(() => B.fit());
  }
  // Undo: a Symbol deleted from the board comes back (the list and the places as they were)…
  const undoStack = [], UNDO_MAX = 20, undoBtn = ctrl('btn-board-undo-symbol');
  const syncUndo = () => { undoBtn.disabled = !undoStack.length && !cellColourCanUndo(); };   // + the colours changed in context (Dec 2, 2026)
  provide({ syncSymbolUndo: () => syncUndo });
  // …and every edit to the Symbol (Diego, Oct 27, 2026: "undo su symbol ctrl z non funziona"), as the Element's: a change
  // that settles (500 ms after the last redraw — Fill the grid, a drop, a variation, a cell's Fit, the grid) keeps what the
  // Symbol was before it. A selection or a zoom changes nothing kept, so it is no step.
  let editBase = null, editT = 0;
  const editKey = w => JSON.stringify([w.gridModel, w.cells, w.clipEnabled, w.overlap, w.zones || null, w.palette && [w.palette.colors, w.palette.colorRule, w.palette.paperColor, w.palette.ground, ...(w.palette.shades ? [w.palette.shades] : [])]]);   // + its shading (Nov 20, 2026): a shadow changed is a step
  const editable = () => state.activeTier === 'symbol';   // (after a Figure visit too — Oct 29, 2026)
  function noteEdit() {
    clearTimeout(editT); editT = 0;
    if (!editable()) return;
    const w = workOf();
    if (!w) return;
    if (editBase && editBase.id === active() && editKey(editBase.work) !== editKey(w)) {
      const d = find(active());
      if (d && d.draft) { delete d.draft; clearTimeout(saveT); snap(); save(); relabel(); announceBirth(d); }   // the first edit: the draft is a Symbol now
      undoStack.push({ kind: 'edit', id: editBase.id, work: editBase.work });
      if (undoStack.length > UNDO_MAX) undoStack.shift();
      syncUndo();
    }
    editBase = { id: active(), work: w };
  }
  function editLater() { if (!editable()) return; clearTimeout(editT); editT = setTimeout(noteEdit, 500); }
  function rebase() { clearTimeout(editT); editT = 0; const w = editable() ? workOf() : null; editBase = w ? { id: active(), work: w } : null; }
  rebaseSymbolEdits = () => { clearTimeout(editT); editT = 0; editBase = null; };   // entering the step: the next settled draw is the baseline (the Palette swap is no edit)
  function pushUndo() {
    clearTimeout(saveT); snap();
    undoStack.push({ items: clone(state.symbols), active: active(), pos: clone(B.pos) });
    if (undoStack.length > UNDO_MAX) undoStack.shift();
    syncUndo();
  }
  function undo() {
    if (cellColourUndo()) return;   // a colours session open: its last colour change first
    if (editT) noteEdit();   // a change not settled yet is a step of its own first
    const u = undoStack.pop();
    if (!u) return;
    if (u.kind === 'edit') {   // an edit: the Symbol as it was before it
      if (!find(u.id)) { syncUndo(); return; }
      if (u.id !== active()) activate(u.id);
      state.symbolSuggestions = []; renderSuggestGallery();
      applyWork(clone(u.work));
      renderSymbol();
      rebase(); clearTimeout(saveT); snap(); save(); syncUndo();
      return;
    }
    clearTimeout(saveT); snap();
    const cur = find(active());   // the Symbol being edited keeps what was done to it since
    Object.assign(B.pos, u.pos);
    load({ items: u.items.map(s => (cur && s.id === cur.id ? cur : s)), active: u.active });
    selectSheets(B, []); save(); B.save(); syncUndo();
  }
  undoBtn.addEventListener('click', undo);
  document.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || state.activeTier !== 'symbol' || (!undoStack.length && !editT) || fvsIsTypingTarget(e.target) || overlayOpen()) return;   // editT: a change still settling
    e.preventDefault(); undo();
  });
  function remove(id) {
    if (id === active() || state.symbols.length < 2) return;
    const i = state.symbols.findIndex(s => s.id === id);
    if (i < 0) return;
    state.symbols.splice(i, 1);
    removeSheet(B, sheetId(id));
    save(); B.save(); drawRings(B);
  }
  function layout() {   // one under the other
    let y = 0;
    state.symbols.forEach(s => {
      const p = B.pos[sheetId(s.id)] || { x: 0, y };
      y = Math.max(y, p.y) + SW + GAP;
      if (s.id === active()) placeLive(s, p.x, p.y); else mountStatic(s, p.x, p.y);
    });
    placeVariations(); relabel();
  }
  function load(list) {   // a list from the store (boot, Undo, another device): the board drawn again
    selectSheets(B, []);
    const kept = { ...B.pos };   // the sheets go and come back: their places stay
    state.symbols.forEach(s => removeSheet(B, sheetId(s.id), s.id === active()));
    Object.assign(B.pos, kept);
    state.symbols = list.items.map(s => ({ ...s, name: s.name || nextName() }));
    const was = active();
    state.activeSymbol = state.symbols.some(s => s.id === list.active) ? list.active : state.symbols[0].id;
    const cur = find(active());
    if (cur.work && cur.work.gridModel && (was !== active() || list.apply)) {
      if (was !== active()) { state.symbolSuggestions = []; renderSuggestGallery(); }
      try { applyWork(cur.work); } catch (err) { console.warn('FVS: the kept Symbol could not be restored', err); }
    }
    layout(); rebase();
  }
  // first: the Symbols as saved (or one, the Symbol the page opened with)
  const first = readSymbols();
  // No Variations sheet on the Symbol step (Diego, Oct 29, 2026: "visto che i risultati prodotti sono scadenti eliminiamo
  // variations con suggest da symbol. lo sposteremo in figure ma dopo"): the sheet and Suggest's controls are off the
  // board; the engine (10-suggest.js, engine/10-suggest.js, suggestZoned) stays, for the Figure later.
  ctrl('board-variations').hidden = true;
  if (first.items.length) load({ ...first, apply: true });
  else {
    state.symbolSlotDefault = true;   // a Project's first Symbol is new too (Dec 2, 2026)
    state.symbols = [{ id: newId(), name: 'Symbol 1', custom: false, work: workOf() }];
    state.activeSymbol = state.symbols[0].id;
    layout();
  }
  syncFigureTab();   // the Figure step: open once a Symbol has content
  wireName(liveLabel, active);
  // the floatbar's Board group (Dec 3, 2026 — Diego: "si aggiungeranno solo quando si clicca su + … si salveranno solo
  // quando si clicca su save"). New symbol = an empty Symbol under the lowest; Save to library = the open Symbol under its
  // board name. The Symbol keeps the entry it saved to (`saved`, in its work row): later saves replace that entry, a rename
  // on the board included (Figures and cells that use it by name follow); a name another entry holds = ` (2)`.
  const newBtn = ctrl('btn-symbol-new'), saveBtn = ctrl('btn-symbol-save');
  newBtn.innerHTML = Organica.icons.get('plus');
  saveBtn.innerHTML = Organica.icons.get('save');
  newBtn.addEventListener('click', () => add());
  saveBtn.addEventListener('click', () => {
    const s = find(active());
    if (!s || !state.symbolGrid) { Organica.notice('Set up a grid first — a Symbol is saved with its grid', { kind: 'info' }); return; }
    const again = !!(s.saved && SYMBOL_LIBRARY.read()[s.saved]);
    const name = saveSymbolAs(s.name, s.saved);
    if (!name) return;
    s.saved = name; save();
    Organica.notice(again ? `“${name}” replaced in the library` : `Saved to library as “${name}”`, { kind: 'info' });
  });
  // a double-click on a variation (Diego, Oct 28, 2026: "per non perdere la versione creata da me … crea un nuovo symbol
  // sotto modificabile"): the Symbol you made stays as it is, the variation becomes a new Symbol below it, edited
  symbolFromVariation = cells => { if (cells && find(active())) add(cells); };
  // the Figure step's Symbols (Oct 29, 2026): the one being edited taken again first (outside the Figure's sandbox)
  boardSymbols = () => { if (state.activeTier !== 'figure') { clearTimeout(saveT); snap(); } return state.symbols.filter(x => !x.draft).map(x => ({ id: x.id, name: x.name, work: x.work, ...(x.from ? { from: x.from, fromWords: fromWords(x) } : {}) })); };
  // A Figure's variation opened here (Oct 30, 2026 — Diego: "La variation diventa editabile come se fosse un nuovo symbol …
  // Symbol 1.a, che se si modifica diventa un symbolo nuovo"): a draft beside its mother, edited; it becomes a Symbol at its
  // first edit (noteEdit) and goes if left untouched. The same variation kept before opens its Symbol instead.
  // → the Symbol's id. from = { symbolId, slot, key, rules, composition } (the Figure's rules, copied onto its Figure)
  const variantName = mother => { const used = new Set(state.symbols.map(x => x.name)); for (let k = 0; k < 26; k++) { const n = mother + '.' + String.fromCharCode(97 + k); if (!used.has(n)) return n; } return nextName(); };
  openSymbolDraft = ({ work, from }) => {
    const kept = state.symbols.find(x => x.from && x.from.key === from.key && !x.draft);
    if (kept) { activate(kept.id); return { id: kept.id, name: kept.name }; }
    clearTimeout(saveT); snap();
    const old = state.symbols.find(x => x.draft); if (old && old.id !== active()) { state.symbols.splice(state.symbols.indexOf(old), 1); removeSheet(B, sheetId(old.id)); }
    const m = find(from.symbolId), w = clone(work);
    w.palette = { ...(w.palette || {}), own: true };   // the colours the variation drew with are this Symbol's own
    const s = { id: newId(), name: variantName(m ? m.name : 'Symbol'), custom: false, work: w, draft: true,
      from: { ...from, name: m ? m.name : from.name || '', hash: m ? fingerprint(m.work) : '', at: new Date().toISOString().slice(0, 10) } };
    state.symbols.push(s);
    const mp = m && B.sheets[sheetId(m.id)] ? posOf(m.id) : null, beside = state.symbols.filter(x => x.from && x.from.symbolId === from.symbolId && x.id !== s.id).length;
    if (mp) mountStatic(s, mp.x + (SW + GAP) * (1 + beside), mp.y); else { const lp = posOf(lowestId()); mountStatic(s, lp.x, lp.y + SW + GAP); }
    activate(s.id);
    requestAnimationFrame(() => B.fit());
    return { id: s.id, name: s.name };
  };
  boardActivateSymbol = id => { if (!find(id)) return false; activate(id); return true; };
  dropSymbolDraft = () => { const d = find(active()); if (!d || !d.draft) return; const back = find(d.from && d.from.symbolId) || state.symbols.find(x => !x.draft); if (back) activate(back.id); };
  const announceBirth = d => { if (Organica.notice) Organica.notice(`${d.name} is a Symbol now — it gets its own Figure`); };
  // the account's copy: taken while the Symbols here are still the ones the page opened with
  const opened = JSON.stringify(first.items), openedHere = JSON.stringify(state.symbols);
  rt.boardPulls.push(WORK.pull().then(() => {
    const l = readSymbols();
    if (l.items.length && JSON.stringify(l.items) !== opened && JSON.stringify(state.symbols) === openedHere) load({ ...l, apply: true });
  }).catch(() => {}));
  // Delete on a selected Symbol sheet removes it — the one being edited too: editing moves to the nearest first. The last
  // one stays. Selected cells win: Delete empties them (12-shell.js).
  document.addEventListener('keydown', ev => {
    if (state.activeTier !== 'symbol' || B.single || (ev.key !== 'Delete' && ev.key !== 'Backspace') || fvsIsTypingTarget(ev.target) || overlayOpen() || state.symbolSelection.size) return;
    let ids = [...B.selected].filter(k => k.startsWith('sy-')).map(k => k.slice(3)).filter(find);
    if (!ids.length) return;
    ev.preventDefault();
    const left = state.symbols.filter(s => !ids.includes(s.id));
    if (!left.length) { ids = ids.filter(id => id !== active()); if (!ids.length) return; }
    pushUndo();
    if (ids.includes(active())) {
      const y = posOf(active()).y;
      const next = left.reduce((a, b) => (Math.abs(posOf(b.id).y - y) < Math.abs(posOf(a.id).y - y) ? b : a));
      activate(next.id);
    }
    ids.forEach(remove);
    selectSheets(B, []);
  });
  B.fitFocus = () => B.fit([sheetId(active())]);
  B.firstFit = () => B.fit([sheetId(active())]);
}

mountElementBoard();
mountComponentBoard();
mountSymbolBoard();
// The boards' gestures reach past them — a rail Element dropped on a cell, Clear board's hold: the same mouse there
// (one that reports a side button held sends no pointerdown), as node-canvas does for its node bar.
Organica.nodeCanvas.chordShim(ctrl('fvs-rail-panel'));
Organica.nodeCanvas.chordShim(document.querySelector('body > .org-floatbar[role="toolbar"]:not(.org-floatbar--top)'));
