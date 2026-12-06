// Flexible Visual System · 12-shell — Shell — tier switch, zoom / pan, shortcuts, panel wiring, export by tier.
// An ES module of fvs/js/main.js. It imports what it uses from earlier files; later files it reaches through hooks.*.
// Architecture + file map: docs/FVS.md §11.
import { pruneEmptyFree } from './engine/11-symbol-ui.js';
import { exportsComponent } from './engine/15-export-library-view.js';
import { rt } from './rt.js';
import {
  DEFAULT_COLOR_RULE, live, pv, state, val
} from './engine/00-core.js';
import { cellClips } from './engine/08-symbol-grid.js';
import {
  BASE_GEOMETRY, CELL_SHAPES, SEED_TYPES, elementBox, frameDims, shapeHasCorners
} from './engine/01-geometry.js';
import {
  CIRCLE_PARAMS, SEED_EXTRAS, getPanelSeed, getSeed, xrId
} from './engine/02-seed-ui.js';
import {
  GALLERY_ZOOM_MAX, getGrid
} from './engine/03-rules.js';
import {
  DEFAULT_APPEARANCE, PATTERN_DEFAULTS, clonePaperGrad, getElementAppearance, readPatternPanel
} from './engine/04-appearance.js';
import {
  layerPlace
} from './engine/05-render-component.js';
import {
  LIBRARY, PAPER_NONE, hexKey, isPaperNone, libraryNames, readLookControls, snapshotComponentElementState
} from './engine/07-library.js';
import {
  elementPool
} from './engine/10-suggest.js';
import {
  ARC_PRESETS, FVS_EXTRAS_LABELS, FVS_RETIRED_EXTRAS, FVS_SEED_ORDER, NEW_LAYER_SCALE, OUTLINE_ICONS,
  POLY_PRESETS, STEP_EXPORT_HINTS, TRI_PRESETS, TRU_IDS, TRU_NEUTRAL, TRU_PRESETS, WEDGE_PRESETS,
  fvsSurfaceLive, readShapeLook, truState
} from './engine/12-shell.js';
import {
  buildPalette, ctrl, syncColorRuleUI, syncQuadrantHint, syncShadeEditor
} from './00-core.js';
import {
  setCellShape
} from './01-geometry.js';
import {
  fhCanUndo, fhEditor, handleSeedUpload, syncCircleRows, syncCopiesRows, syncDependentRows, syncFreehandEditor
} from './02-seed-ui.js';
import {
  setGalleryThumbVars, syncComponentGridUI
} from './03-rules.js';
import {
  showPatternControls, showPhotoControls, syncGroundBlock, syncGroundInkOptions, syncGroundTileNote, syncLookBlocks
} from './04-appearance.js';
import {
  exportElement, measureElementInk, renderGallery, renderSeedPreview, saveElementView, setElementView, syncElementViewUI
} from './05-render-component.js';
import {
  exitComponentEditMode, exportSelected, generate,
  populateComponentStarterGallery, renderComponentEditCanvas, savePieceAsSeed, resizeRhythmBeat, setMirrorLine, turnRhythmStep, setMirrorSpan, splitElementReset,
  syncExhaustiveHint, syncGenerateButton, noteGenerateReference, generateBlock, rulePicker, syncRuleSaveUI, saveRule, syncUserRules, RULES, syncRuleAvailability, syncRuleAxisNote, syncRuleUI, syncSeedUI, toggleSplitQuadrant, syncAxisValuesUI, syncRuleAxesUI, turnsChanged
} from './06-component-ui.js';
import {
  renderLayersUI, renderLibrary, restoreComponentElementState, syncColourGroupRules, layersChanged
} from './07-library.js';
import {
  buildEmptySymbolGrid, buildFitAllAnchorGrid, exportFvsGrid, runComponentArrival, setOff, syncFitAnchorUI, syncOverlapSection
} from './08-symbol-grid.js';
import {
  generateSymbolCells, renderSymbolPool
} from './10-suggest.js';
import {
  applySymbolRule, applyToSelection, bindSymbolCanvasSelection, bindSymbolTrackDrag,
  closeCellContentOverlay, exportSymbol, openCellContentOverlayForAll,
  SYMBOL_CELLS, bindCellProps, renderCellPropertiesPanel, renderSymbol, renderSymbolCanvasOnly, renderSymbolLibrary,
  renderTrackLabelsOverlay, syncContentFilter, syncManualBlock, syncStartSegs, syncSymbolRuleUI
} from './11-symbol-ui.js';
import { hooks, provide } from './hooks.js';
import { isFigureLoaded, loadFigureTier } from './lazy.js';
// Names earlier files reach at run time (hooks.*) — live getters.
provide({
  setTier: () => setTier, syncExportHint: () => syncExportHint, syncStepFocus: () => syncStepFocus,
  autoProportions: () => autoProportions, syncProportionsUI: () => syncProportionsUI, fitSeedToCanvas: () => fitSeedToCanvas,
  fireChange: () => fireChange, onAppearanceChange: () => onAppearanceChange,
  paperSwatch: () => paperSwatch, setPaperUI: () => setPaperUI, syncPaperGrad: () => syncPaperGrad, syncArcType: () => syncArcType,
  syncExtrasTypes: () => syncExtrasTypes, syncFvsZoomHud: () => syncFvsZoomHud,
  syncIrregularRows: () => syncIrregularRows, syncPolyStepMax: () => syncPolyStepMax,
  syncPolyType: () => syncPolyType, syncSymbolViewUI: () => syncSymbolViewUI,
  syncTriType: () => syncTriType, syncTruType: () => syncTruType, syncWedgeType: () => syncWedgeType
});
export function updateStepHint(tier) {
  let msg = '';
  if (tier === 'symbol' && libraryNames(LIBRARY.read()).length === 0 && !elementPool().length) {
    msg = 'Nothing saved yet — a Symbol is built from saved Components or Elements: save some first.';
  }
  const h = ctrl('stepnav-hint'); h.textContent = msg; h.hidden = !msg;   // inside the Symbol view (the top strip is gone, Oct 9, 2026)
}
// The steps have their own bar at the top since Oct 28, 2026 (#fvs-stepbar, .org-floatbar--top); from Oct 9 they
// lived in the left dock, moved between its bars.
const STEP_ICONS = { element: 'node-element', component: 'node-component', symbol: 'fvs-symbol', figure: 'fvs-figure' };

// The floatbar Export on the Figure graph is not a menu: it shows the Export node (17-figure-graph.js) — no chevron,
// no popup state, its own name. Every other step (and Compose) gets the menu back.
export function syncExportButton() {
  const b = ctrl('btn-export'), graph = state.activeTier === 'figure' && !document.body.classList.contains('fg-composing');
  b.classList.toggle('is-graph-export', graph);
  b.setAttribute('aria-label', graph ? 'Export — show the Export node' : 'Export');
  if (graph) { b.removeAttribute('aria-expanded'); b.removeAttribute('aria-haspopup'); } else { if (!b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-haspopup', 'dialog'); }
}
// Element and Component are one step since Dec 3, 2026 (Diego — "Element with Repeat", docs/FVS.md §2): the Element step
// shows each Element with its generated components beside it, and the panel holds the Element's sections and its
// Grid / Rule / Axes / Colourways. 'component' stays an internal step for Component Edit only (its single view, the
// Component block alone); asked for anywhere else (a saved Component opened, ?step=component, an old caller) it is
// the Element step. The step bar shows Element pressed for both.
export const shownStep = tier => (tier === 'component' ? 'element' : tier);
export function setTier(tier, opts = {}) {
  // The Component step is part of the Element step (Dec 3, 2026): asking for it lands there with a Component in focus
  // (a recipe, a saved Component opened), so Export takes the Component; asking for the Element puts the Element in focus
  if (tier === 'component' && !opts.edit && !state.componentEditMode) { tier = 'element'; live.stepFocus = 'component'; }
  else if (tier === 'element') live.stepFocus = opts.focus || 'element';
  // Navigating away mid-edit abandons it (no auto-save) — otherwise
  // #component-edit-view and the disabled Grid/Rule controls would stay
  // stuck in their edit-mode state the next time Component tier is shown.
  if (state.componentEditMode && tier !== 'component') exitComponentEditMode();
  if (hooks.exitSymbolEdit && tier !== 'symbol') hooks.exitSymbolEdit({ leaving: true });   // a Symbol cell edited in context: kept, the panel put back (11-symbol-edit)
  const prevTier = state.activeTier;
  if (hooks.symbolPaletteSwap) hooks.symbolPaletteSwap(prevTier, tier);   // the Symbol keeps its own Palette (before the step changes, so the Element's is saved on it)
  // See snapshotComponentElementState()/restoreComponentElementState() —
  // Figure is a sandbox; entering it captures how Element/Component looked,
  // leaving it back to either of those tiers puts it back exactly as it was,
  // regardless of what recipes were previewed while inside Figure. A visit
  // that never leaves Figure (or leaves via Symbol) keeps the ONE pending
  // snapshot from the first entry, so the original pre-exploration state
  // survives any number of Figure↔Symbol hops in between.
  if (tier === 'figure' && prevTier !== 'figure' && hooks.boardSymbols) hooks.boardSymbols();   // the Symbol being edited, kept before the sandbox opens (the Figure's sync reads it)
  if (tier === 'figure' && prevTier !== 'figure' && !state.preFigureSnapshot) {
    state.preFigureSnapshot = snapshotComponentElementState();
  } else if (prevTier === 'figure' && (tier === 'component' || tier === 'element') && state.preFigureSnapshot) {
    restoreComponentElementState(state.preFigureSnapshot);
    state.preFigureSnapshot = null;
  }
  state.activeTier = tier;
  if (hooks.exitSymbolEdit && tier !== 'symbol') hooks.exitSymbolEdit({ leaving: true });   // again, the step changed: the Palette swap's redraw above ran while the step was still Symbol and could bind the selection again (a selected Component's panel stayed open on the Element step — Dec 1, 2026); with no edit it lets the selection's Element panel go
  syncShadeEditor();   // Shadow › Cell edge: only where cells meet
  syncColorRuleUI();   // Keep own colours shows on the Symbol step only
  syncFigureTab();
  ctrl('tier-tabs').querySelectorAll('[data-tier]').forEach(t => t.setAttribute('aria-pressed', String(t.dataset.tier === shownStep(tier))));
  // the Element step: the Element's sections and then the Component's (Grid · Rule · Axes · Colourways)
  document.querySelectorAll('.tier-block').forEach(b => b.classList.toggle('active', b.dataset.tier === tier || (tier === 'element' && b.dataset.tier === 'component')));
  document.body.classList.toggle('fvs-step-element', tier === 'element');
  document.querySelectorAll('#canvas-wrap .tier-view').forEach(v => v.classList.toggle('active', v.dataset.tier === tier));
  syncExportHint();
  // Reset / Upload only act on the Element's Shape.
  ctrl('fb-cell-shape').hidden = !(tier === 'element' || tier === 'component');
  if (ctrl('fb-cell-shape').hidden) setCellShapeOpen(false);   // its second layer closes with it
  ctrl('fb-element-actions').hidden = !(tier === 'element');
  ctrl('fb-element-board').hidden = tier !== 'element';   // Board: New element · Save all · Undo · Clear board (O-125)
  // the Component's bar on the Element step too (Generate, Show grid); its own Clear board and Undo only in Component Edit —
  // the Element's act on both (18-step-boards.js)
  ctrl('fb-component-actions').hidden = !(tier === 'component' || tier === 'element');
  ctrl('btn-board-clear-component').hidden = tier !== 'component';
  ctrl('btn-undo-components').hidden = tier !== 'component';
  syncStepFocus();   // the Element step: the floatbar and the panel follow what is picked, the Element or its Components
  ctrl('fb-symbol-actions').hidden = !(tier === 'symbol');
  if (hooks.syncSymbolPaletteHint) hooks.syncSymbolPaletteHint(); else ctrl('palette-symbol-hint').hidden = true;   // “Symbol’s own” only once it is (Oct 26, 2026)
  ctrl('fb-figure-actions').hidden = !(tier === 'figure' && !document.body.classList.contains('fg-composing'));
  ctrl('fb-compose-actions').hidden = !(tier === 'figure' && document.body.classList.contains('fg-composing'));
  ctrl('fg-nodebar-dock').hidden = tier !== 'figure';   // the left dock: Library rail on the other steps, the node bar here
  hooks.syncRailTier(tier);
  syncExportButton();
  syncQuadrantHint();
  hooks.closeLibview();
  if (tier === 'symbol') {
    // A first visit starts the pool with every saved Component (up to the 8-slot cap),
    // most recently saved first — so a fresh Symbol is built from the full saved set, not a subset.
    if (!state.symbolPool.length) {
      const lib = LIBRARY.read();
      state.symbolPool = libraryNames(lib).sort((a, b) => String(lib[b].savedAt || '').localeCompare(String(lib[a].savedAt || ''))).slice(0, 8).map(name => ({ name, weight: 1 }));
    }
    renderSymbolPool(); renderSymbol(); renderSymbolLibrary();
    if (!state.symbolGrid) buildEmptySymbolGrid();
  }
  else if (tier === 'element') {
    renderSeedPreview();
    if (state.components.length === 0 && state.componentAutoGenerated !== false) populateComponentStarterGallery();
    else renderGallery();
  }
  else if (tier === 'figure') {   // Figure loads on demand (lazy.js): the first visit renders once it has arrived
    if (isFigureLoaded()) hooks.renderFigureTier();
    else loadFigureTier().then(() => { if (state.activeTier === 'figure') hooks.renderFigureTier(); });
  }
  else if (tier === 'component') {
    if (state.components.length === 0 && state.componentAutoGenerated !== false) populateComponentStarterGallery();
    else renderGallery();
  }
  else { renderGallery(); }
  syncFreehandEditor();
  updateStepHint(tier);
  syncFvsZoomHud();
  if (hooks.boardTierShown) hooks.boardTierShown(tier);   // a step board's first visit: its saved view, or fit (16-board.js)
  if (hooks.syncSelBar) hooks.syncSelBar();   // the selection bar lives on the Symbol step only
}

// ── Zoom. Element, Component and Symbol are boards (16-board.js, Oct 2026): the wheel zooms the board,
// Space / ⌥ / the middle button pan it. Component Edit's single view keeps its own zoom here:
//   · Component Edit: the suite's Organica.createZoomPan, live only while Edit shows. FVS's own clicks and
//     drags stay theirs: a pan starts only with Space / ⌥ held or the middle button (`panStart`).
//     Double-click / "reset" = 100%.
//   · the candidates on the board: galleryZoom sets their size (the --thumb-w/h vars, 2× on the board).
// Keyboard shortcuts — list-only (each is handled by its own listener below); `?` shows them.
[['⌘Z', 'Undo (Element, Component, Figure, Freehand)', 'Edit'], ['⌘⇧Z', 'Redo (Figure)', 'Edit'], ['⌥↑ / ⌥↓', 'Component Edit: bring forward / send backward', 'Edit'], ['⌥↑ / ⌥↓', 'Symbol: bring forward / send backward', 'Edit'],
 ['Space (hold)', 'Pan the board', 'View'], ['Shift+1', 'Fit the board', 'View'], ['Shift+2', 'Fit the selection', 'View'],
 ['Space', 'Figure: shuffle', 'Figure'], ['V', 'Figure: variations', 'Figure'], ['[ / ]', 'Figure: nudge size', 'Figure'],
 ['1–6', 'Figure: pick a paint tool', 'Figure'], ['R / m / M', 'Figure: rotate / mirror V / mirror H the handle target', 'Figure'],
 ['V / B', 'Symbol: Select / Brush', 'Edit'], ['Delete / ⌫', 'Symbol, Component Edit: empty the selected cells', 'Edit'], ['⌘A', 'Component Edit: select every cell', 'Edit'],
 ['Esc', 'Close gallery / overlay', 'General']
].forEach(([keys, label, group]) => Organica.shortcuts.add({ keys, label, group }));
export var fvsPanKey = false;
// Delete / Backspace on selected Symbol cells = the Choose-content → Empty tile (the cell goes blank).
document.addEventListener('keydown', e => {
  if ((e.key !== 'Delete' && e.key !== 'Backspace') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (state.activeTier !== 'symbol' || !state.symbolSelection.size) return;
  if (fvsIsTypingTarget(e.target) || (e.target.closest && e.target.closest('.org-modal, #symbol-content-overlay'))) return;
  e.preventDefault();   // Backspace must not navigate back
  applyToSelection(cell => (cell.locked ? {} : { source: 'empty', rotation: 0, flipH: false, flipV: false, fitMode: live.contentOverlayFit, scale: 1, padding: 0, pad: null, anchorX: 0, anchorY: 0 }));
  if (pruneEmptyFree()) { if (hooks.selectionTouched) hooks.selectionTouched(null); renderSymbolCanvasOnly(); }   // an emptied free layer goes (§3)
  renderCellPropertiesPanel();
});
export var fvsIsTypingTarget = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && fvsZoomActive() && !fvsIsTypingTarget(e.target)) {
    if (!fvsPanKey) { fvsPanKey = true; document.body.classList.add('fvs-pan-key'); }
    if (fvsZoomActive() && fvsZoomActive().zoom > 1.001) e.preventDefault();   // no page scroll while panning
  }
  if (e.key === 'Alt') document.body.classList.add('fvs-pan-key');
});
document.addEventListener('keyup', e => {
  if (e.code === 'Space') { fvsPanKey = false; }
  if (!fvsPanKey && !e.altKey) document.body.classList.remove('fvs-pan-key');
});
window.addEventListener('blur', () => { fvsPanKey = false; document.body.classList.remove('fvs-pan-key'); });
export var FVS_ZOOM_SURFACES = [
  { tier: 'component', canvas: 'component-edit-frame', wrap: 'component-edit-view', ready: () => !!state.componentEditMode },
];
export var fvsZoom = {};
export function fvsZoomActive() { if (!FVS_ZOOM_SURFACES) return null; const sf = FVS_ZOOM_SURFACES.find(fvsSurfaceLive); return sf ? fvsZoom[sf.tier] : null; }
export function galleryZoomTo(z) {
  rt.galleryZoom = Math.min(GALLERY_ZOOM_MAX, Math.max(1, z));
  setGalleryThumbVars(frameDims(getGrid()));
  syncFvsZoomHud();
}
export function syncFvsZoomHud() {
  if (!FVS_ZOOM_SURFACES) return;   // startup: setTier can run before this block
  const zp = fvsZoomActive();
  const z = zp ? zp.zoom : 1;   // a board shows its zoom in its sheets' size
  ctrl('zoom-level').textContent = Math.round(z * 100) + '%';
  ctrl('zoom-hud').classList.toggle('visible', z > 1.001);
}
FVS_ZOOM_SURFACES.forEach(sf => {
  const canvas = ctrl(sf.canvas);
  canvas.classList.add('fvs-zoomable');
  fvsZoom[sf.tier] = Organica.createZoomPan({
    canvas,
    wrap: sf.wrap ? ctrl(sf.wrap) : document.querySelector(`#canvas-wrap .tier-view[data-tier="${sf.tier}"]`),
    isReady: () => fvsSurfaceLive(sf),
    panStart: e => e.button === 1 || (e.button === 0 && (e.altKey || fvsPanKey)),
    onChange(st) { canvas.classList.toggle('zoomed', st.zoomed); if (fvsSurfaceLive(sf)) syncFvsZoomHud(); },
  });
});
ctrl('zoom-reset').addEventListener('click', () => { const zp = fvsZoomActive(); if (zp) zp.reset(); });

export function syncTriType() {
  const cur = [val('rg-base'), val('rg-height'), val('rg-tri-apex')];
  const hit = Object.keys(TRI_PRESETS).find(k => TRI_PRESETS[k].every((v, i) => v === cur[i]));
  ctrl('sel-tri-type').value = hit || 'custom';
}
ctrl('sel-tri-type').addEventListener('change', e => {
  const p = TRI_PRESETS[e.target.value];
  if (!p) return;
  [['rg-base', 'v-base'], ['rg-height', 'v-height'], ['rg-tri-apex', 'v-tri-apex']].forEach(([id, vid], i) => { ctrl(id).value = p[i]; ctrl(vid).textContent = p[i]; });
  renderGallery(); renderSeedPreview();
});
ctrl('rg-base').addEventListener('input', e => { ctrl('v-base').textContent = e.target.value; syncTriType(); renderGallery(); renderSeedPreview(); });
ctrl('rg-height').addEventListener('input', e => { ctrl('v-height').textContent = e.target.value; syncTriType(); renderGallery(); renderSeedPreview(); });
ctrl('rg-tri-apex').addEventListener('input', e => { ctrl('v-tri-apex').textContent = e.target.value; syncTriType(); renderGallery(); renderSeedPreview(); });
export function syncTruType() {
  const cur = truState();
  const hit = Object.keys(TRU_PRESETS).find(k => { const t = { ...TRU_NEUTRAL, ...TRU_PRESETS[k] }; return Object.keys(t).every(f => t[f] === cur[f]); });
  ctrl('sel-tru-type').value = hit || 'custom';
}
ctrl('sel-tru-type').addEventListener('change', e => {
  const pr = TRU_PRESETS[e.target.value];
  if (!pr) return;
  const t = { ...TRU_NEUTRAL, ...pr };
  ctrl('sel-tru-fans').value = String(t.fans);
  Object.keys(TRU_IDS).forEach(k => { const el = ctrl(TRU_IDS[k]); el.value = t[k]; const v = ctrl('v-' + TRU_IDS[k].slice(3)); if (v) v.textContent = t[k]; });
  renderGallery(); renderSeedPreview();
});
ctrl('sel-tru-fans').addEventListener('change', () => { syncTruType(); renderGallery(); renderSeedPreview(); });
Object.values(TRU_IDS).concat(['rg-tru-gap']).forEach(id => ctrl(id).addEventListener('input', syncTruType));
export function syncArcType() {
  const cur = val('rg-arc-sweep');
  ctrl('sel-arc-type').value = Object.keys(ARC_PRESETS).find(k => ARC_PRESETS[k] === cur) || 'custom';
}
ctrl('sel-arc-type').addEventListener('change', e => {
  const sw = ARC_PRESETS[e.target.value];
  if (sw == null) return;
  ctrl('rg-arc-sweep').value = sw; ctrl('v-arc-sweep').textContent = sw;
  renderGallery(); renderSeedPreview();
});
ctrl('rg-arc-sweep').addEventListener('input', syncArcType);
ctrl('rg-thickness').addEventListener('input', e => { ctrl('v-thickness').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-arc-count').addEventListener('input', e => { ctrl('v-arc-count').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-arc-ratio').addEventListener('input', e => { ctrl('v-arc-ratio').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
export function syncWedgeType() {
  const cur = [val('rg-wedge-angle'), val('rg-wedge-inner')];
  ctrl('sel-wedge-type').value = Object.keys(WEDGE_PRESETS).find(k => cur.every((v, i) => v === WEDGE_PRESETS[k][i])) || 'custom';   // Angle + Hole: the Rotation is placement
}
ctrl('sel-wedge-type').addEventListener('change', e => {
  const p = WEDGE_PRESETS[e.target.value];
  if (!p) return;
  [['rg-wedge-angle', 'v-wedge-angle'], ['rg-wedge-inner', 'v-wedge-inner']].forEach(([id, vid], i) => { ctrl(id).value = p[i]; ctrl(vid).textContent = p[i]; });
  // Quarter and Three-quarter turn 45° so the straight edges lie on the cell's axes (Nov 25, 2026, O-98 c): the
  // Element's Rotation, or the layer's own in a stack. Its input handler re-renders.
  const rot = ctrl(state.layers ? 'rg-layer-rotate' : 'rg-element-rotate');
  if (+rot.value !== p[2]) { rot.value = p[2]; rot.dispatchEvent(new Event('input', { bubbles: true })); }
  renderGallery(); renderSeedPreview();
});
[['rg-wedge-round', 'v-wedge-round'], ['rg-wedge-rotate', 'v-wedge-rotate'], ['rg-wedge-curve', 'v-wedge-curve'], ['rg-wedge-irregular', 'v-wedge-irregular'], ['rg-wedge-seed', 'v-wedge-seed']].forEach(([id, vid]) => {
  ctrl(id).addEventListener('input', e => { ctrl(vid).textContent = e.target.value; renderGallery(); renderSeedPreview(); });
});
ctrl('rg-wedge-angle').addEventListener('input', e => { ctrl('v-wedge-angle').textContent = e.target.value; syncWedgeType(); renderGallery(); renderSeedPreview(); });
ctrl('rg-wedge-inner').addEventListener('input', e => { ctrl('v-wedge-inner').textContent = e.target.value; syncWedgeType(); renderGallery(); renderSeedPreview(); });
ctrl('rg-wedge-squash').addEventListener('input', e => { ctrl('v-wedge-squash').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
// Build the extras rows into each shape's block, then wire them (label readout,
// derived Type shortcut, re-render). Called once at boot, before the first render.
export function buildSeedExtras() {
  Object.entries(SEED_EXTRAS).forEach(([shape, sh]) => {
    const block = ctrl('seed-' + shape + '-block');
    sh.rows.forEach(r => {
      const row = document.createElement('div'); row.className = 'ctrl-row';
      const [label, title] = FVS_EXTRAS_LABELS[r.key] || [r.label, r.title];
      const lab = document.createElement('div'); lab.className = 'ctrl-label'; lab.textContent = label; if (title || r.title) lab.title = title || r.title; row.appendChild(lab);
      if (r.kind === 'select') {
        const sel = document.createElement('select'); sel.className = 'panel-select'; sel.id = xrId(sh, r); sel.setAttribute('aria-label', sh.prefix + ' ' + label);
        r.options.forEach(([v, t]) => { const o = new Option(t, v); if (v === r.def) o.defaultSelected = true; sel.appendChild(o); });
        sel.value = r.def; row.appendChild(sel);
      } else {
        const inp = document.createElement('input'); inp.type = 'range'; inp.id = xrId(sh, r); inp.min = r.min; inp.max = r.max; inp.step = 1; inp.setAttribute('value', r.def); inp.value = r.def; row.appendChild(inp);
        const out = document.createElement('span'); out.className = 'ctrl-val'; out.id = 'v-' + sh.prefix + '-' + r.id; out.textContent = r.def; row.appendChild(out);
      }
      (FVS_RETIRED_EXTRAS.has(r.key) ? ctrl('seed-legacy') : block).appendChild(row);
    });
    if (sh.type) {
      const row = document.createElement('div'); row.className = 'ctrl-row';
      const lab = document.createElement('div'); lab.className = 'ctrl-label'; lab.textContent = 'Type'; lab.title = sh.type.title; row.appendChild(lab);
      const sel = document.createElement('select'); sel.className = 'panel-select'; sel.id = 'sel-' + sh.prefix + '-type'; sel.setAttribute('aria-label', sh.type.label);
      Object.entries(sh.type.presets).forEach(([k, [t]], i) => { const o = new Option(t, k); if (i === 0) o.defaultSelected = true; sel.appendChild(o); });
      sel.appendChild(new Option('Custom', 'custom')); sel.value = Object.keys(sh.type.presets)[0]; row.appendChild(sel);
      block.insertBefore(row, block.firstChild);
      sel.addEventListener('change', () => {
        const p = sh.type.presets[sel.value]; if (!p) return;
        Object.entries(p[1]).forEach(([id, v]) => { ctrl(id).value = v; const vv = ctrl(id.replace(/^rg-/, 'v-')); if (vv) vv.textContent = v; });
        renderGallery(); renderSeedPreview();
      });
      [...new Set(Object.values(sh.type.presets).flatMap(p => Object.keys(p[1])))].forEach(id => ctrl(id).addEventListener('input', () => syncExtrasType(sh)));   // every key any preset sets, not just the first preset's
    }
    sh.rows.forEach(r => {
      const el = ctrl(xrId(sh, r));
      el.addEventListener(r.kind === 'select' ? 'change' : 'input', e => {
        if (r.kind !== 'select') ctrl('v-' + sh.prefix + '-' + r.id).textContent = e.target.value;
        if (sh.type) syncExtrasType(sh);
        renderGallery(); renderSeedPreview();
      });
    });
  });
  Object.entries(FVS_SEED_ORDER).forEach(([shape, ids]) => {
    const block = ctrl('seed-' + shape + '-block');
    ids.forEach(id => block.appendChild(ctrl(id).closest('.ctrl-row')));
  });
}
export function syncExtrasType(sh) {
  const sel = ctrl('sel-' + sh.prefix + '-type'); if (!sel) return;
  const hit = Object.keys(sh.type.presets).find(k => Object.entries(sh.type.presets[k][1]).every(([id, v]) => val(id) === v));
  sel.value = hit || 'custom';
}
export function syncExtrasTypes() { Object.values(SEED_EXTRAS).forEach(sh => { if (sh.type) syncExtrasType(sh); }); }
buildSeedExtras();
// Any edit in the Seed panel may reveal / hide a dependent row (SEED_DEPENDS).
['input', 'change'].forEach(ev => ctrl('sel-seed-type').closest('.panel-section').addEventListener(ev, syncDependentRows));
['rg-inner-count', 'rg-inner-ratio', 'sel-inner-anchor'].forEach(id => ['input', 'change'].forEach(ev => ctrl(id).addEventListener(ev, syncCopiesRows)));   // on the inputs: they travel into a layer's card with the look block

export function syncPolyType() {
  const cur = [val('rg-poly-sides')];
  ctrl('sel-poly-type').value = Object.keys(POLY_PRESETS).find(k => POLY_PRESETS[k].every((v, i) => v === cur[i])) || 'custom';
}
export function syncPolyStepMax() {
  const max = Math.max(1, Math.floor((val('rg-poly-sides') - 1) / 2)), el = ctrl('rg-poly-step');
  el.max = max;
  if (+el.value > max) { el.value = max; ctrl('v-poly-step').textContent = max; }
}
ctrl('sel-poly-type').addEventListener('change', e => {
  const p = POLY_PRESETS[e.target.value];
  if (!p) return;
  [['rg-poly-sides', 'v-poly-sides']].forEach(([id, vid], i) => { ctrl(id).value = p[i]; ctrl(vid).textContent = p[i]; });
  syncPolyStepMax(); renderGallery(); renderSeedPreview();
});
ctrl('sel-poly-style').addEventListener('change', () => { renderGallery(); renderSeedPreview(); });
[['rg-poly-step', 'v-poly-step'], ['rg-poly-curve', 'v-poly-curve'], ['rg-poly-outline', 'v-poly-outline'], ['rg-poly-rotate', 'v-poly-rotate'], ['rg-poly-skew', 'v-poly-skew']].forEach(([id, vid]) => {
  ctrl(id).addEventListener('input', e => { ctrl(vid).textContent = e.target.value; if (id === 'rg-poly-rotate') syncPolyType(); renderGallery(); renderSeedPreview(); });
});
ctrl('rg-poly-sides').addEventListener('input', e => { ctrl('v-poly-sides').textContent = e.target.value; syncPolyStepMax(); syncPolyType(); renderGallery(); renderSeedPreview(); });
ctrl('rg-poly-corner').addEventListener('input', e => { ctrl('v-poly-corner').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-poly-irregular').addEventListener('input', e => { ctrl('v-poly-irregular').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-poly-seed').addEventListener('input', e => { ctrl('v-poly-seed').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-star-points').addEventListener('input', e => { ctrl('v-star-points').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-star-inner').addEventListener('input', e => { ctrl('v-star-inner').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-star-irregular').addEventListener('input', e => { ctrl('v-star-irregular').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-star-seed').addEventListener('input', e => { ctrl('v-star-seed').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-rr-width').addEventListener('input', e => { ctrl('v-rr-width').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-rr-height').addEventListener('input', e => { ctrl('v-rr-height').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-rr-corner').addEventListener('input', e => { ctrl('v-rr-corner').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-chev-notch').addEventListener('input', e => { ctrl('v-chev-notch').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-chev-arm').addEventListener('input', e => { ctrl('v-chev-arm').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-chev-squash').addEventListener('input', e => { ctrl('v-chev-squash').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-cross-armwidth').addEventListener('input', e => { ctrl('v-cross-armwidth').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-cross-armlength').addEventListener('input', e => { ctrl('v-cross-armlength').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-cross-corner').addEventListener('input', e => { ctrl('v-cross-corner').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-lens-width').addEventListener('input', e => { ctrl('v-lens-width').textContent = e.target.value; renderGallery(); renderSeedPreview(); });
ctrl('rg-cellsize').addEventListener('input', e => { ctrl('v-cellsize').textContent = e.target.value; renderGallery(); });
ctrl('rg-gap').addEventListener('input', e => { ctrl('v-gap').textContent = e.target.value; renderGallery(); });
ctrl('rg-random-count').addEventListener('input', e => { ctrl('v-random-count').textContent = e.target.value; });
[].forEach(([rangeId, valId]) => {
  ctrl(rangeId).addEventListener('input', e => { ctrl(valId).textContent = e.target.value; });
});

ctrl('sel-seed-type').addEventListener('change', () => {
  ctrl('rg-poly-base').value = 0; ctrl('rg-star-base').value = -90;   // a Polygon picked now starts with its first corner to the right, a Star still points up (Oct 10, 2026)
  syncSeedUI(); renderGallery(); renderSeedPreview();
});
ctrl('btn-upload-seed').addEventListener('click', () => ctrl('file-seed').click());
ctrl('file-seed').addEventListener('change', e => {
  const file = e.target.files[0];
  if (file) handleSeedUpload(file);
  e.target.value = '';
});
// Creator library lives in a floatbar popover; opening it (re)reads the shared library.

// Cell shape: picks the cell the Element is drawn for; the lattice row picks the Component's cell count.
ctrl('fb-cell-shape').querySelectorAll('[data-cell]').forEach(b => { b.innerHTML = Organica.icons.get('fvs-cell-' + b.dataset.cell); });
// Cell shape (Dec 4, 2026 — Diego, as Cell fit): one button whose face is the picked shape opens the five as a second
// layer; picking one closes it. The face follows the pressed one (its icon and its name, a Rectangle's ratio included).
export function setCellShapeOpen(open) {
  ctrl('btn-cell-shape').setAttribute('aria-expanded', String(open));
  ctrl('cell-shape-layer').dataset.open = String(open);
}
export function syncCellShapeFace() {
  const on = ctrl('cell-shape-layer').querySelector('[data-cell][aria-pressed="true"]') || ctrl('cell-shape-layer').querySelector('[data-cell="square"]');
  const btn = ctrl('btn-cell-shape'), ico = ctrl('ico-cell-shape');
  if (ico.dataset.face !== on.dataset.cell) { ico.innerHTML = on.querySelector('svg') ? on.querySelector('svg').innerHTML : ''; ico.dataset.face = on.dataset.cell; }   // data-face, not data-cell: [data-cell] picks the shapes
  btn.setAttribute('aria-label', on.getAttribute('aria-label'));
}
ctrl('btn-cell-shape').addEventListener('click', e => setCellShapeOpen(e.currentTarget.getAttribute('aria-expanded') !== 'true'));
ctrl('cell-shape-layer').addEventListener('click', e => {
  const b = e.target.closest('[data-cell]'); if (!b) return;
  setCellShapeOpen(false);
  if (b.dataset.cell !== state.cellKey) setCellShape(b.dataset.cell);
  syncCellShapeFace();
});
new MutationObserver(syncCellShapeFace).observe(ctrl('cell-shape-layer'), { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-label'] });   // a shape set elsewhere (a project, a recipe, Undo) and the Rectangle's ratio
syncCellShapeFace();
ctrl('seg-grid-outline').querySelectorAll('.seg-btn').forEach(b => { b.innerHTML = Organica.icons.get(OUTLINE_ICONS[b.dataset.outline]); });
ctrl('seg-grid-outline').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
  state.cellOutline[state.cellShape] = b.dataset.outline;
  syncComponentGridUI(); syncRuleAvailability(); renderGallery();
});
ctrl('rg-grid-rings').addEventListener('input', e => {
  state.cellLattice[state.cellShape] = +e.target.value;
  syncComponentGridUI(); syncRuleAvailability(); renderGallery();
});
[['rg-grid-cols', 'v-grid-cols'], ['rg-grid-rows', 'v-grid-rows']].forEach(([id, valId]) => ctrl(id).addEventListener('input', e => {
  ctrl(valId).textContent = e.target.value;
  state.loomGrid = null;   // picking columns × rows replaces a legacy Loom grid
  syncComponentGridUI();
  syncRuleAvailability();
  renderGallery();
}));

// Element appearance feeds every tier that draws the Element, so a change
// re-renders all of them (the inactive tiers' DOM is just hidden, not gone).
export function onAppearanceChange() {
  if (state.layers) state.layers.items[state.layers.active].look = readLookControls();
  syncLookBlocks();
  renderSeedPreview();
  renderGallery();
  renderSymbol();
  renderSymbolLibrary();
  renderLibrary();
}
ctrl('sel-element-fillmode').addEventListener('change', onAppearanceChange);

// New Seed parameters (same pattern as the original rg-* listeners: label
// readout, then re-render the gallery + the Element preview).
[['rg-inner-count', 'v-inner-count'], ['rg-inner-ratio', 'v-inner-ratio'],
 ['rg-tri-corner', 'v-tri-corner'], ['rg-tri-curve', 'v-tri-curve'], ['rg-tri-irregular', 'v-tri-irregular'], ['rg-tri-seed', 'v-tri-seed'], ['rg-tri-outline', 'v-tri-outline'],
 ['rg-tru-core', 'v-tru-core'], ['rg-tru-spread', 'v-tru-spread'], ['rg-tru-reach', 'v-tru-reach'], ['rg-tru-ramp', 'v-tru-ramp'],
 ['rg-tru-curve', 'v-tru-curve'], ['rg-tru-round', 'v-tru-round'], ['rg-tru-segs', 'v-tru-segs'], ['rg-tru-gap', 'v-tru-gap'],
 ['rg-arc-sweep', 'v-arc-sweep'], ['rg-arc-start', 'v-arc-start'], ['rg-arc-round', 'v-arc-round'], ['rg-arc-segs', 'v-arc-segs'], ['rg-arc-gap', 'v-arc-gap'],
 ['rg-arc-taper', 'v-arc-taper'], ['rg-arc-irregular', 'v-arc-irregular'], ['rg-arc-seed', 'v-arc-seed'], ['rg-poly-radius', 'v-poly-radius'], ['rg-star-radius', 'v-star-radius'],
 ['rg-circle-radius', 'v-circle-radius'], ['rg-seg-len', 'v-seg-len'], ['rg-seg-weight', 'v-seg-weight'], ['rg-drop-radius', 'v-drop-radius'],
 ['rg-drop-tail', 'v-drop-tail'], ['rg-blob-radius', 'v-blob-radius'], ['rg-blob-amount', 'v-blob-amount'],
 ['rg-blob-seed', 'v-blob-seed']].forEach(([id, vid]) => {
  ctrl(id).addEventListener('input', e => { ctrl(vid).textContent = e.target.value; renderGallery(); renderSeedPreview(); });
});
ctrl('ck-seg-round').addEventListener('change', () => { renderGallery(); renderSeedPreview(); });
// In FVS Repeat X/Y tile the canvas and Space X/Y are the gap between tiles — 0 (touching) is valid here.
['rg-seg-spaceX', 'rg-seg-spaceY'].forEach(id => { if (ctrl(id)) ctrl(id).min = 0; });
CIRCLE_PARAMS.forEach(([k, id]) => {
  ctrl('rg-circle-' + id).addEventListener('input', e => { ctrl('v-circle-' + id).textContent = e.target.value; syncCircleRows(); renderGallery(); renderSeedPreview(); });
});
['sel-circle-interior', 'sel-circle-trim'].forEach(id => {
  ctrl(id).addEventListener('change', () => { syncCircleRows(); renderGallery(); renderSeedPreview(); });
});
// resetSeedShape (used by the floatbar Reset Element): restores every control of the CURRENT shape's own
// block to its markup default, plus Copies and the shape's Appearance (see below). Type, Palette and Paper are untouched;
// Freehand clears the drawing; an uploaded / Creator seed has no parameters.
// Each control gets its real input/change event, so its own listener refreshes
// the readout + gallery + preview and the slider fill (core.js delegate) follows.
export function resetSeedShape() {
  const type = pv('sel-seed-type');
  ['rg-inner-count', 'rg-inner-ratio', 'rg-element-cutout'].forEach(id => {   // Copies + Cut out belong to the Seed, whatever its shape
    const el = ctrl(id);
    if (el.value !== el.defaultValue) { el.value = el.defaultValue; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  { const a = ctrl('sel-inner-anchor'); delete a.dataset.before; if (a.value !== 'bbox') { a.value = 'bbox'; a.dispatchEvent(new Event('change', { bubbles: true })); } }
  // "Tutta la forma" (Diego, Oct 4, 2026): Reset brings the shape back to how it opens the first time — its
  // Appearance too, the same defaults a shape switch starts from. Single shape: Style / Stroke / Width / Length /
  // Cut out / Scale / Move / Rotate / pattern. With layers: only the active layer's own look (Style, Stroke,
  // Width, Length, Cut out) — its place and the whole-Element Scale / Move / Rotate belong to the group.
  // Palette and Paper are never touched.
  if (!state.layers) applyShapeLook(null);
  else {
    ctrl('sel-element-fillmode').value = DEFAULT_APPEARANCE.fillMode;
    [['strokew', DEFAULT_APPEARANCE.strokeW], ['w', 1], ['l', 1]].forEach(([k, v]) => { ctrl('rg-element-' + k).value = v; ctrl('v-element-' + k).textContent = v; });
    ctrl('ck-element-rounded').checked = DEFAULT_APPEARANCE.rounded;
    [['irregular', 0], ['irrwaves', 6], ['irrseed', 1]].forEach(([k, v]) => { ctrl('rg-element-' + k).value = v; ctrl('v-element-' + k).textContent = v; });
    ctrl('sel-element-irrmode').value = 'corners';
    syncIrregularRows();
    syncLookBlocks();
  }
  if (type === 'segment') ctrl('ck-element-rounded').checked = false;   // a Segment's own default: square ends
  onAppearanceChange();
  if (type === 'freehand') { if (fhEditor) fhEditor.clear(); return; }
  const block = document.getElementById('seed-' + type + '-block');
  if (!block) return;
  // the shape's own block + the retired (hidden) inputs, so an old snapshot's leftover Rotate/Radius resets too
  [...block.querySelectorAll('input, select'), ...ctrl('seed-legacy').querySelectorAll('input, select')].forEach(el => {
    if (el.type === 'checkbox') { if (el.checked !== el.defaultChecked) { el.checked = el.defaultChecked; el.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    if (el.tagName === 'SELECT') {
      const i = Math.max(0, Array.from(el.options).findIndex(o => o.defaultSelected));
      if (el.selectedIndex !== i) { el.selectedIndex = i; el.dispatchEvent(new Event('change', { bubbles: true })); }
      return;
    }
    if (el.value !== el.defaultValue) { el.value = el.defaultValue; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  syncDependentRows(); renderGallery(); renderSeedPreview();
}
// The floatbar Reset (Diego, Oct 5, 2026: "a total reset of everything"): the Element as FVS opens it — one
// shape (the picker's first-load default), its parameters and Look & place at their defaults, no layers, the
// default palette (one black ink, colour rule default) and a white Paper without texture. Saved Elements,
// Components and Symbols are untouched. Hold to confirm (data-hold, core.js): it throws the current Element away.
export function resetElement() {
  if (state.layers) { state.layers = null; renderLayersUI(); }
  const sel = ctrl('sel-seed-type'), first = Math.max(0, Array.from(sel.options).findIndex(o => o.defaultSelected));
  if (sel.selectedIndex !== first) { sel.selectedIndex = first; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  rt.shapeLooks = {};   // every shape forgets its remembered Look & place (a shape switch would bring it back)
  // every shape's own parameters, not only the open one's (a Star left at 8 points stays 8 otherwise)
  document.querySelectorAll('[id^="seed-"][id$="-block"]').forEach(block => block.querySelectorAll('input, select').forEach(el => {
    if (el.type === 'checkbox') { if (el.checked !== el.defaultChecked) { el.checked = el.defaultChecked; el.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    if (el.tagName === 'SELECT') { const i = Math.max(0, Array.from(el.options).findIndex(o => o.defaultSelected)); if (el.selectedIndex !== i) { el.selectedIndex = i; el.dispatchEvent(new Event('change', { bubbles: true })); } return; }
    if (el.value !== el.defaultValue) { el.value = el.defaultValue; el.dispatchEvent(new Event('input', { bubbles: true })); }
  }));
  resetSeedShape();   // the open shape's parameters + Look & place
  state.colors = ['#000000']; state.colorRule = { ...DEFAULT_COLOR_RULE };
  syncColorRuleUI(); buildPalette();
  paperSwatch.setPattern(false); live.paperPatternOn = false;
  paperSwatch.setGradient(false); live.paperGradOn = false; live.paperGrad = null;
  setPaperUI('#ffffff');
  onAppearanceChange(); renderGallery(); renderSeedPreview();
}
ctrl('btn-reset-seed').addEventListener('click', resetElement);

// ⤢ Fit to canvas (one-shot, same maths as Genesis's Fit to grid): measure the
// Seed's ink as drawn at Scale 1 / Move 0 (Width/Length, Rotation and the stroke
// kept — measureElementInk), then write the Scale + Move sliders so it fills the
// cell edge to edge, centred, never past it. Goes stale if the shape's
// own parameters change afterwards — press it again.
export function fitSeedToCanvas() {
  const seed = getSeed();
  const geo = SEED_TYPES[seed.type].geometry(seed);
  if (!geo || !geo.d) return;
  const a = getElementAppearance();
  const bb = measureElementInk(geo, { ...a, scale: 1, mx: 0, my: 0 }).bb;
  // A Segment is a zero-height line — only bail when BOTH dimensions are ~0.
  if (!bb || (bb.width < 0.01 && bb.height < 0.01)) return;
  const setCtl = (k, v) => { ctrl('rg-element-' + k).value = v; ctrl('v-element-' + k).textContent = val('rg-element-' + k); };
  // Floored to the slider's step, never rounded up — a rounded-up Scale pushed the shape past the edge.
  // A Rectangle cell (Oct 26, 2026): whole inside its chosen box, centred (the box is centred in the 0..100 square)
  const bx = state.cellAspectMode === 'fixed' ? elementBox() : null;
  setCtl('scale', Math.floor((bx ? Math.min(bx.w / Math.max(bb.width, 0.01), bx.h / Math.max(bb.height, 0.01)) : 100 / Math.max(bb.width, bb.height)) * 1000) / 1000);
  const S = val('rg-element-scale');   // the slider may clamp — centre with the scale it actually holds
  setCtl('mx', Math.round(S * (50 - (bb.x + bb.width / 2)) * 10) / 10);
  setCtl('my', Math.round(S * (50 - (bb.y + bb.height / 2)) * 10) / 10);
  onAppearanceChange();
}
ctrl('btn-fit-seed').addEventListener('click', fitSeedToCanvas);
// Proportions (Oct 23, 2026 — Diego): Square, or the Drawing's own (its ink as drawn, cropped: Width / Length count,
// Scale / Move don't). A box within 2 % of square is square. The Component's cells take it, the rules turn by half
// turns (rotationStepOf), and the ink is fitted to fill it (Fit to canvas).
const ratioText = a => a === 1 ? '1:1' : a < 1 ? `1:${+(1 / a).toFixed(2)}` : `${+a.toFixed(2)}:1`;
function inkAspect() {
  const seed = getSeed(), geo = SEED_TYPES[seed.type].geometry(seed);
  if (!geo || !geo.d) return 1;
  const bb = measureElementInk(geo, { ...getElementAppearance(), scale: 1, mx: 0, my: 0 }).bb;
  if (!bb || bb.width < 0.01 || bb.height < 0.01) return 1;
  const a = Math.max(0.05, Math.min(20, bb.width / bb.height));   // a long wordmark is easily 6 : 1 (Oct 23, 2026; was capped at 5)
  return Math.abs(a - 1) <= 0.02 ? 1 : +a.toFixed(4);
}
const RECT_LONG = [2, 1.5, 4 / 3];   // the presets' long side : short side — 1:2 · 2:3 · 3:4
const rectLabel = (long, portrait) => { const i = RECT_LONG.findIndex(v => Math.abs(v - long) < 0.002), p = [[1, 2], [2, 3], [3, 4]][i]; return p ? (portrait ? p.join(':') : [p[1], p[0]].join(':')) : null; };
function syncRectUI() {
  const rect = state.cellAspectMode === 'fixed', a = state.cellAspect, portrait = a <= 1, long = portrait ? 1 / a : a;
  ctrl('element-rect-row').hidden = !rect;
  ctrl('seg-element-proportions').hidden = rect;
  ctrl('seg-element-rect-ratio').hidden = !rect;
  const fb = ctrl('fb-cell-shape').querySelector('[data-cell="rectangle"]');
  if (!rect) { ctrl('element-rect-long-row').hidden = true; fb.setAttribute('aria-label', 'Cell shape: Rectangle'); return; }
  const preset = rt.rectFree ? null : rectLabel(long, portrait);
  ctrl('seg-element-rect').querySelectorAll('.seg-btn').forEach(b => { const on = (b.dataset.orient === 'portrait') === portrait; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  ctrl('seg-element-rect-ratio').querySelectorAll('.seg-btn').forEach((b, i) => {
    if (b.dataset.ratio !== 'free') b.textContent = portrait ? ['1:2', '2:3', '3:4'][i] : ['2:1', '3:2', '4:3'][i];   // width first
    const on = b.dataset.ratio === 'free' ? !preset : !!preset && Math.abs(+b.dataset.ratio - long) < 0.002;
    b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
  });
  ctrl('element-rect-long-row').hidden = !!preset;
  ctrl('rg-element-rect-long').value = long;
  ctrl('v-element-rect-long').textContent = ratioText(a);
  fb.setAttribute('aria-label', 'Cell shape: Rectangle, ' + (preset || ratioText(a)));
}
function setRectBox(a) {   // the Rectangle's box changed: the drawing fits whole in it (Diego, Oct 26, 2026)
  state.cellAspect = a; state.rectAspect = a;
  fitSeedToCanvas();
  syncRuleAvailability(); syncAxisValuesUI(); syncProportionsUI(); syncGenerateButton();
}
ctrl('seg-element-rect').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn');
  if (!b || state.cellAspectMode !== 'fixed' || (b.dataset.orient === 'portrait') === (state.cellAspect <= 1)) return;
  setRectBox(1 / state.cellAspect);
});
ctrl('seg-element-rect-ratio').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn');
  if (!b || state.cellAspectMode !== 'fixed') return;
  const portrait = state.cellAspect <= 1;
  rt.rectFree = b.dataset.ratio === 'free';
  const long = rt.rectFree ? (portrait ? 1 / state.cellAspect : state.cellAspect) : +b.dataset.ratio;
  setRectBox(portrait ? 1 / long : long);
});
ctrl('rg-element-rect-long').addEventListener('input', e => {
  if (state.cellAspectMode !== 'fixed') return;
  const long = +e.target.value, portrait = state.cellAspect <= 1;
  rt.rectFree = true;
  setRectBox(+(portrait ? 1 / long : long).toFixed(4));
});
export function syncProportionsUI() {
  syncRectUI();
  // every cell shape (Oct 23, 2026): Cell shape fits any cell; Drawing (a Rectangle box) is a square cell's only
  ctrl('seg-element-proportions').querySelector('[data-prop="drawing"]').hidden = state.cellShape !== 'square' || state.cellAspectMode === 'fixed';
  const on = state.cellAspect !== 1 && state.cellShape === 'square';
  ctrl('seg-element-proportions').querySelectorAll('.seg-btn').forEach(b => { const v = b.dataset.prop === (on ? 'drawing' : 'square'); b.classList.toggle('active', v); b.setAttribute('aria-pressed', String(v)); });
  ctrl('seg-element-proportions').querySelector('[data-prop="drawing"]').setAttribute('aria-label', on ? 'Drawing, ' + ratioText(state.cellAspect) : 'Drawing');
}
// Cell shape (Diego, Oct 23, 2026: "change Square to Cell shape and, based on the cell shape, fit it to the cell and
// stretch it"): the box is the cell's own again and the drawing is stretched to fill the cell's bounds — Width / Length
// set from the ink as drawn (Scale 1), centred; a circle / triangle / hexagon cell then fits it whole inside (fitGeoToCell)
function stretchToCell() {
  const seed = getSeed(), geo = SEED_TYPES[seed.type].geometry(seed);
  if (!geo || !geo.d) return onAppearanceChange();
  const app = getElementAppearance(), bb = measureElementInk(geo, { ...app, scale: 1, mx: 0, my: 0 }).bb;
  if (!bb || bb.width < 0.01 || bb.height < 0.01) return onAppearanceChange();   // a line: nothing to stretch across
  const poly = state.cellShape === 'square' ? [[0, 0], [100, 100]] : CELL_SHAPES[state.cellShape].poly;
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const clamp = v => Math.max(0.25, Math.min(2, v)), w0 = app.w || 1, l0 = app.l || 1;
  const w = Math.round(clamp(w0 * (x1 - x0) / bb.width) * 100) / 100, l = Math.round(clamp(l0 * (y1 - y0) / bb.height) * 100) / 100;
  const setCtl = (k, v) => { ctrl('rg-element-' + k).value = v; ctrl('v-element-' + k).textContent = val('rg-element-' + k); };
  setCtl('w', w); setCtl('l', l); setCtl('scale', 1);
  const sx = val('rg-element-w') / w0, sy = val('rg-element-l') / l0;   // the ink's new centre, then moved onto the cell's
  setCtl('mx', Math.round(((x0 + x1) / 2 - 50 - sx * (bb.x + bb.width / 2 - 50)) * 10) / 10);
  setCtl('my', Math.round(((y0 + y1) / 2 - 50 - sy * (bb.y + bb.height / 2 - 50)) * 10) / 10);
  onAppearanceChange();
}
function setProportions(mode) {
  state.cellAspect = mode === 'drawing' ? inkAspect() : 1;
  if (mode === 'drawing') fitSeedToCanvas(); else stretchToCell();
  syncRuleAvailability(); syncAxisValuesUI(); syncProportionsUI(); syncGenerateButton();
}
export function autoProportions() {   // an upload: a drawing that is not square keeps its own proportions
  if (state.cellShape !== 'square') return;
  if (state.cellAspectMode === 'fixed') { fitSeedToCanvas(); return; }   // a Rectangle keeps its chosen box: the upload fits whole in it
  const a = inkAspect();
  if (a === 1) { state.cellAspect = 1; onAppearanceChange(); syncProportionsUI(); return; }   // a square drawing: left as drawn, no stretch
  setProportions('drawing');
  if (a !== 1) Organica.notice('Proportions set from the drawing — ' + ratioText(a), { kind: 'info' });
}
ctrl('seg-element-proportions').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn');
  if (!b) return;
  setProportions(b.dataset.prop);
  // Drawing on a drawing within 2 % of square stays Square — say so, or the press seems to do nothing (Diego, Oct 23, 2026)
  if (b.dataset.prop === 'drawing' && state.cellAspect === 1) Organica.notice('This drawing is already square — 1:1', { kind: 'info' });
});
['rg-element-w', 'rg-element-l'].forEach(id => ctrl(id).addEventListener('change', () => { if (state.cellAspect !== 1 && state.cellAspectMode !== 'fixed') setProportions('drawing'); }));   // a stretch changes the drawing's proportions — not a Rectangle's, whose box is chosen (Oct 26, 2026)

// The Element canvas's View: Show as tile (+ Layout / Turn) and Snap (05-render-component.js keeps the state).
ctrl('btn-element-view-tile').addEventListener('click', e => {
  if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;
  rt.elementAids.tile = !rt.elementAids.tile; saveElementView(); renderSeedPreview();
});
ctrl('btn-element-view-snap').addEventListener('click', () => { rt.elementAids.snap = !rt.elementAids.snap; saveElementView(); syncElementViewUI(); });
ctrl('element-tile-flyout').addEventListener('click', e => {
  const b = e.target.closest('[data-tile-layout], [data-tile-turn]');
  if (!b || b.getAttribute('aria-disabled') === 'true') return;
  if (b.dataset.tileLayout) rt.elementAids.layout = b.dataset.tileLayout; else rt.elementAids.turn = b.dataset.tileTurn;
  saveElementView(); renderSeedPreview();
});
ctrl('sel-arc-pivot').addEventListener('change', () => { renderGallery(); renderSeedPreview(); });
ctrl('sel-inner-anchor').addEventListener('change', () => { renderGallery(); renderSeedPreview(); });

// A Segment is a filled bar (segmentBar), so Style stays as it is. Its ends
// are square by default: picking Segment turns Rounded caps OFF (it only
// matters in Stroke style, where the bar is outlined); leaving Segment gives
// back what you had. In a multi-layer Element this is the ACTIVE layer's own
// setting only (remembered on the layer itself), never the other layers'.
export let roundedBeforeSegment = null;
export function applyShapeLook(look) {   // the Element's own look — not the Paper (ground), which belongs to the whole Element
  const a = { ...DEFAULT_APPEARANCE, ...PATTERN_DEFAULTS, ...(look || {}) };
  ctrl('sel-element-fillmode').value = a.fillMode;
  ctrl('rg-element-strokew').value = a.strokeW; ctrl('v-element-strokew').textContent = a.strokeW;
  ctrl('ck-element-rounded').checked = a.rounded;
  ['w', 'l', 'scale', 'mx', 'my', 'rotate'].forEach(k => { ctrl('rg-element-' + k).value = a[k]; ctrl('v-element-' + k).textContent = a[k]; });
  // Cut out is a Seed param, but it sits with Width / Length and is remembered per shape like them (Diego, Oct 4, 2026):
  // a shape opened for the first time starts solid, going back restores its own.
  { const h = look && look.cutOut != null ? look.cutOut : 0; ctrl('rg-element-cutout').value = h; ctrl('v-element-cutout').textContent = h; }
  [['irregular', 0], ['irrwaves', 6], ['irrseed', 1]].forEach(([k, def]) => {   // Irregularity: per shape too, same rule as Cut out
    const key = { irregular: 'irregular', irrwaves: 'irrWaves', irrseed: 'irrSeed' }[k], v = look && look[key] != null ? look[key] : def;
    ctrl('rg-element-' + k).value = v; ctrl('v-element-' + k).textContent = v;
  });
  ctrl('sel-element-irrmode').value = look && look.irrMode === 'outline' ? 'outline' : 'corners';
  syncIrregularRows();
  showPatternControls(a);
  showPhotoControls(a);
  syncLookBlocks();
}
ctrl('sel-seed-type').addEventListener('change', () => {
  const type = pv('sel-seed-type'), ck = ctrl('ck-element-rounded');
  if (!state.layers && rt.lastShapeType && rt.lastShapeType !== type) {
    rt.shapeLooks[rt.lastShapeType] = readShapeLook();
    applyShapeLook(rt.shapeLooks[type]);   // undefined → defaults
    onAppearanceChange();
  }
  rt.lastShapeType = type;
  const layer = state.layers ? state.layers.items[state.layers.active] : null;
  // A Segment layer is a canvas pattern (Repeat X/Y tile the whole cell): if the
  // layer still has its untouched new-layer placement, give it the full canvas —
  // otherwise its repeats stay inside the central 60%. A placement set by hand stays.
  // Leaving Segment gives the starting scale back, if it's still untouched.
  if (layer) {
    const pl = layerPlace(layer), untouched = !pl.mx && !pl.my && !pl.rotate;
    let moved = false;
    if (type === 'segment' && untouched && pl.scale === NEW_LAYER_SCALE) { layer.place = { ...pl, scale: 1 }; layer.segmentFullCanvas = true; moved = true; }
    else if (type !== 'segment' && layer.segmentFullCanvas) {
      if (untouched && pl.scale === 1) { layer.place = { ...pl, scale: NEW_LAYER_SCALE }; moved = true; }
      delete layer.segmentFullCanvas;
    }
    if (moved) { renderLayersUI(); renderGallery(); renderSeedPreview(); }
  }
  const saved = layer ? layer.roundedBeforeSegment : roundedBeforeSegment;
  const setSaved = v => { if (layer) { if (v != null) layer.roundedBeforeSegment = v; else delete layer.roundedBeforeSegment; } else roundedBeforeSegment = v; };
  if (type === 'segment' && ck.checked) {
    setSaved(true);
    ck.checked = false; onAppearanceChange();   // onAppearanceChange stores it on the active layer
  } else if (type !== 'segment' && saved != null) {
    setSaved(null);
    ck.checked = saved; onAppearanceChange();
  }
});
rt.lastShapeType = pv('sel-seed-type');   // the shape the panel starts on

ctrl('ck-fh-close').addEventListener('change', e => { if (fhEditor) fhEditor.setClosed(e.target.checked); });
ctrl('ck-fh-smooth').addEventListener('change', e => { if (fhEditor) fhEditor.setSmooth(e.target.checked); });
ctrl('btn-fh-undo').addEventListener('click', () => { if (fhEditor) fhEditor.undo(); });
ctrl('btn-fh-clear').addEventListener('click', () => { if (fhEditor) fhEditor.clear(); });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'z' && fhCanUndo() && state.activeTier === 'element' && pv('sel-seed-type') === 'freehand') {
    e.preventDefault(); fhEditor.undo();
  }
});
export let fhResizeT = 0;
window.addEventListener('resize', () => { clearTimeout(fhResizeT); fhResizeT = setTimeout(syncFreehandEditor, 120); });
ctrl('ck-element-rounded').addEventListener('change', onAppearanceChange);
ctrl('sel-element-pattern').addEventListener('change', onAppearanceChange);
ctrl('chk-element-patcut').addEventListener('change', onAppearanceChange);
// Own pattern (O-135): on — the Element's pattern waits in live.patStash and the block edits this layer's (a copy to
// start from); off — the layer uses the Element's again.
ctrl('chk-element-ownpat').addEventListener('change', e => {
  if (e.target.checked) live.patStash = readPatternPanel();
  else if (live.patStash) { const s = live.patStash; live.patStash = null; showPatternControls(s); }
  onAppearanceChange();
});
ctrl('sel-ground-pattern').addEventListener('change', () => { syncGroundBlock(); syncGroundTileNote(); onAppearanceChange(); });
ctrl('sel-ground-ink').addEventListener('change', onAppearanceChange);
['sel-ground-tile', 'sel-ground-layout', 'sel-ground-turn'].forEach(id => ctrl(id).addEventListener('change', () => { syncGroundTileNote(); onAppearanceChange(); }));
ctrl('rg-ground-patsize').addEventListener('input', e => { ctrl('v-ground-patsize').textContent = e.target.value; onAppearanceChange(); });
['patspacing', 'patweight', 'patangle'].forEach(k => ctrl('rg-ground-' + k).addEventListener('input', e => { ctrl('v-ground-' + k).textContent = e.target.value; syncGroundTileNote(); onAppearanceChange(); }));
['patamp', 'patperiod', 'patphase', 'patirreg', 'patseed', 'patcx', 'patcy'].forEach(k => ctrl('rg-ground-' + k).addEventListener('input', e => { ctrl('v-ground-' + k).textContent = e.target.value; syncGroundBlock(); onAppearanceChange(); }));   // the masking tape on the Paper
syncGroundInkOptions();
// Cut out is a Seed parameter (getPanelSeed → every renderer, each layer its own), shown here beside Width / Length.
// Irregularity rows: Mode / Waves / Seed hide at 0; Mode hides when the shape has no corners (Outline is then the
// only way); Waves shows only when the outline ripples.
export function syncIrregularRows() {
  const on = val('rg-element-irregular') > 0, type = pv('sel-seed-type');
  let corners = false;
  if (on && BASE_GEOMETRY[type]) { try { corners = shapeHasCorners(BASE_GEOMETRY[type](getPanelSeed())); } catch (e) { corners = false; } }
  const rippling = !corners || pv('sel-element-irrmode') === 'outline';
  ctrl('row-element-irrmode').hidden = !(on && corners);
  ctrl('row-element-irrwaves').hidden = !(on && rippling);
  ctrl('row-element-irrseed').hidden = !on;
}
['rg-element-irregular', 'rg-element-irrwaves', 'rg-element-irrseed'].forEach(id => ctrl(id).addEventListener('input', e => {
  ctrl(id.replace(/^rg-/, 'v-')).textContent = e.target.value; syncIrregularRows(); renderGallery(); renderSeedPreview();
}));
ctrl('sel-element-irrmode').addEventListener('change', () => { syncIrregularRows(); renderGallery(); renderSeedPreview(); });
ctrl('rg-element-cutout').addEventListener('input', e => { ctrl('v-element-cutout').textContent = e.target.value; syncCopiesRows(); renderGallery(); renderSeedPreview(); });
['strokew', 'w', 'l', 'scale', 'mx', 'my', 'rotate', 'patspacing', 'patweight', 'patangle', 'patamp', 'patperiod', 'patphase', 'patirreg', 'patseed', 'patcx', 'patcy'].forEach(k => {
  ctrl('rg-element-' + k).addEventListener('input', e => { ctrl('v-element-' + k).textContent = e.target.value; onAppearanceChange(); });
});

// The floatbar's View toggles. Three are preview overlays (state.symbolView); Clip to cell is the Symbol's own
// setting (state.symbolClipEnabled — it is in the export and saved with the Symbol), kept in the same row
// because it is switched the same way.
// Clip to cell (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §2): per cell, on the selected cells only (⌘A = every cell);
// pressed when every selected cell with content clips, "mixed" when some do, off with nothing selected.
const clipTargets = () => [...state.symbolSelection].map(i => state.symbolCells[i]).filter(c => c && !c.free && c.source !== 'empty');   // a free layer has no cell (§3)
export function syncSymbolViewUI() {
  document.querySelectorAll('#fb-symbol-actions [data-view]').forEach(b => {
    const k = b.dataset.view;
    if (k !== 'clip') { b.setAttribute('aria-pressed', String(!!state.symbolView[k])); return; }
    const n = state.symbolSelection.size, t = clipTargets(), on = t.filter(cellClips).length;
    b.setAttribute('aria-pressed', !t.length ? 'false' : on === t.length ? 'true' : on ? 'mixed' : 'false');
    setOff(b, !t.length, !n);
    const frees = [...state.symbolSelection].filter(i => state.symbolCells[i] && state.symbolCells[i].free).length;
    b.setAttribute('aria-label', !n ? 'Clip to cell — select cells first (⌘A selects every cell)' : `Clip to cell · ${n} selected cell${n === 1 ? '' : 's'}${t.length ? (frees ? ' — grid cells only' : '') : frees === n ? ' — ' + (frees === 1 ? 'free layer' : 'free layers') + ' (no cell to clip to)' : ' — nothing to clip (empty)'}`);
  });
}
ctrl('btn-component-view-guides').addEventListener('click', e => {
  if (e.currentTarget.getAttribute('aria-disabled') === 'true') return;   // off while Show as tile is on
  state.componentGuides = !state.componentGuides;
  e.currentTarget.setAttribute('aria-pressed', String(state.componentGuides));
  renderComponentEditCanvas();
});
ctrl('btn-component-view-tile').addEventListener('click', e => {   // Show as tile in Component Edit (Oct 26, 2026)
  rt.ceTileView = !rt.ceTileView;
  e.currentTarget.setAttribute('aria-pressed', String(rt.ceTileView));
  renderComponentEditCanvas(); if (hooks.syncCeCellProps) hooks.syncCeCellProps();   // Show guides follows (off while tiled)
});
ctrl('btn-component-view-outline').addEventListener('click', e => {
  state.componentGridOutline = !state.componentGridOutline;
  e.currentTarget.setAttribute('aria-pressed', String(state.componentGridOutline));
  renderGallery(); renderComponentEditCanvas();
});
document.querySelectorAll('#fb-symbol-actions [data-view]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.view;
  if (k === 'clip') { const t = clipTargets(); if (!t.length) return; const all = t.every(cellClips); t.forEach(c => { delete c.clipByOverlap; }); applyToSelection({ clip: !all }); syncOverlapSection(); }   // from mixed: every one on; the Overlap note counts the clipped cells
  else state.symbolView[k] = !state.symbolView[k];
  syncSymbolViewUI();
  renderSymbolCanvasOnly();
  if (k === 'clip') renderCellPropertiesPanel();
}));
syncSymbolViewUI();

ctrl('sel-symbol-fill').addEventListener('change', e => {
  ctrl('symbol-generate-block').hidden = !(e.target.value === 'generate');
  ctrl('symbol-suggest-block').hidden = !(e.target.value === 'suggest');
  syncManualBlock();
  ctrl('symbol-rule-block').hidden = !(e.target.value === 'rule');
  if (e.target.value === 'manual') renderCellPropertiesPanel();
  if (e.target.value === 'rule') syncSymbolRuleUI();
});
ctrl('btn-symbol-regenerate').addEventListener('click', generateSymbolCells);
ctrl('btn-symbol-seed-random').addEventListener('click', () => { ctrl('num-symbol-seed').value = Math.floor(Math.random() * 1e6); });

// ── Rule layer wiring — one delegated listener on the rule block re-applies
// live (debounced, lock-aware) on any control change; buttons are explicit. ──
ctrl('sel-symbol-rule').addEventListener('change', syncSymbolRuleUI);
ctrl('chk-rule-scale').addEventListener('change', syncSymbolRuleUI);
ctrl('btn-symbol-apply-rule').addEventListener('click', () => applySymbolRule());
ctrl('btn-symbol-clear-rule').addEventListener('click', () => applySymbolRule({ resetAll: true }));
ctrl('btn-rule-seed-random').addEventListener('click', () => { ctrl('num-rule-seed').value = Math.floor(Math.random() * 1e6); applySymbolRule(); });
export let ruleApplyQueued = false;
export function scheduleRuleApply() {
  if (ruleApplyQueued) return;
  ruleApplyQueued = true;
  requestAnimationFrame(() => { ruleApplyQueued = false; applySymbolRule(); });
}
ctrl('symbol-rule-block').addEventListener('input', e => {
  if (e.target.type === 'range') {
    const v = ctrl(e.target.id.replace(/^rg-/, 'v-'));
    if (v) v.textContent = e.target.value;
  }
  scheduleRuleApply();
});
ctrl('symbol-rule-block').addEventListener('change', scheduleRuleApply);
// Start at · A · B → the hidden swap checkbox of its rule block (the Symbol step and the Figure's Compose copy alike)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-start-seg] .seg-btn'); if (!b) return;
  const chk = b.closest('.rule-params') && b.closest('.rule-params').querySelector('[data-start-check]'); if (!chk) return;
  const v = b.dataset.start === '1'; if (chk.checked === v) return;
  chk.checked = v; chk.dispatchEvent(new Event('change', { bubbles: true }));
  syncStartSegs(b.closest('.rule-params'));
});

// ── Cell properties panel — one shared editor for whatever is currently
// selected (state.symbolSelection), written via applyToSelection(). ──
bindSymbolCanvasSelection();
bindSymbolTrackDrag();
// The track-% overlay is real HTML positioned in screen px (see
// renderTrackLabelsOverlay) — unlike the SVG content it sits over, it does
// not rescale itself when the frame's own box changes size, so a plain
// window resize needs its own reposition pass, cheap enough to run on every
// frame of it.
new ResizeObserver(() => { if (state.symbolGrid) renderTrackLabelsOverlay(); }).observe(ctrl('symbol-frame'));
buildFitAllAnchorGrid();
rt.symbolAnchorPopover = Organica.popover(ctrl('btn-symbol-anchor'), ctrl('symbol-anchor-popover'));
// Cell fit (Dec 3, 2026 — Diego): the Fit buttons + Anchor are a second layer over one button, open until the same
// button is pressed again — a disclosure, not Organica.popover (which closes on any outside click and when Anchor's
// own flyout, inside the layer, opens). Closing it closes Anchor's flyout too.
export function setCellFitOpen(open) {
  const btn = ctrl('btn-symbol-cellfit'), layer = ctrl('symbol-cellfit-layer');
  btn.setAttribute('aria-expanded', String(open));
  layer.dataset.open = String(open);
  if (!open && rt.symbolAnchorPopover) rt.symbolAnchorPopover.close();
}
ctrl('btn-symbol-cellfit').addEventListener('click', e => {
  setCellFitOpen(e.currentTarget.getAttribute('aria-expanded') !== 'true');
});
syncFitAnchorUI();
ctrl('btn-rule-choose-content').addEventListener('click', openCellContentOverlayForAll);
ctrl('btn-content-overlay-close').addEventListener('click', closeCellContentOverlay);
ctrl('seg-content-filter').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn'); if (!b) return;
  rt.contentFilter = b.dataset.filter; syncContentFilter();
});
ctrl('seg-content-fit').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn'); if (!b) return;
  live.contentOverlayFit = b.dataset.fit;
  ctrl('seg-content-fit').querySelectorAll('.seg-btn').forEach(x => {
    x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b));
  });
});
ctrl('symbol-content-overlay').addEventListener('click', e => {
  if (e.target === ctrl('symbol-content-overlay')) closeCellContentOverlay(); // click on the backdrop itself
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !ctrl('symbol-content-overlay').hidden) closeCellContentOverlay();
});
bindCellProps('', SYMBOL_CELLS);

ctrl('tier-tabs').querySelectorAll('[data-tier]').forEach(btn => { btn.innerHTML = Organica.icons.get(STEP_ICONS[btn.dataset.tier]); });
ctrl('tier-tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tier]'); if (!b) return;
  if (b.getAttribute('aria-disabled') === 'true') { Organica.notice('Fill a cell in Roots symbols first — each Symbol becomes a Figure', { kind: 'info' }); return; }
  setTier(b.dataset.tier);
});
// The Figure step is there once a Symbol has content (Diego, Oct 29, 2026: "Figure è attivo solo quando almeno un symbol
// è creato"): aria-disabled + the reason in its name (the tooltip), focusable; the click says what to do.
export function symbolFilledAny() {
  return (hooks.boardSymbols ? hooks.boardSymbols() : []).some(s => s.work && s.work.gridModel && (s.work.cells || []).some(c => c && c.source && c.source !== 'empty'));
}
export function syncFigureTab() {
  const b = ctrl('tier-tabs').querySelector('[data-tier="figure"]'); if (!b) return;
  const off = state.activeTier !== 'figure' && !symbolFilledAny();
  b.setAttribute('aria-disabled', String(off));
  b.setAttribute('aria-label', off ? 'Figure — fill a cell in Roots symbols first' : 'Figure');
}

export const repaintPaper = () => { renderGallery(); renderSeedPreview(); if (state.symbolGrid) renderSymbolCanvasOnly(); };
let paperReady = false;   // the swatch's first onChange runs while it is built, before the gradient's editor exists
export const paperSwatch = Organica.palette.swatch('paper', {
  initial: '#ffffff',
  // Paper = colour + an optional gradient + an optional pattern (O-141, Dec 6, 2026): the Gradient and Pattern icons
  gradient: { panel: ctrl('paper-gradient-block'), title: 'Gradient — the Paper fades between colours', disabledTitle: 'Gradient — off while the Paper is transparent', onToggle: on => {
    live.paperGradOn = on;
    if (on && !live.paperGrad) live.paperGrad = newPaperGrad();
    syncPaperGrad(); onAppearanceChange();
  } },
  pattern: { panel: ctrl('paper-pattern-block'), onToggle: on => { live.paperPatternOn = on; syncGroundBlock(); onAppearanceChange(); } },
  // picking a colour always means an opaque paper again; the colour is the gradient's own stop
  onChange: (hex) => {
    state.paperColor = hexKey(hex);
    if (live.paperGrad) live.paperGrad.stops[live.paperGrad.colourAt | 0] = state.paperColor;
    syncPaperClearUI(); if (paperReady) syncPaperGrad(); repaintPaper();
  },
});
// The Paper gradient (O-141 … O-146): the shared gradient editor, its Gradient part only (Type Linear · Radial, Angle,
// the stop bar, Reverse, Space evenly), the Paper colour its own stop — a click on that stop opens the Paper's picker.
// A new one: the Paper → the first ink that is not the Paper (never a flat gradient on a one-ink Palette).
function newPaperGrad() {
  const paper = isPaperNone(state.paperColor) ? (hexKey(pv('hex-paper')) || '#ffffff') : state.paperColor;
  const other = state.colors.find(c => String(c).toLowerCase() !== String(paper).toLowerCase()) || (Organica.color.hexToOklch(paper).l > 0.5 ? '#000000' : '#ffffff');
  return clonePaperGrad({ stops: [paper, other], colourAt: 0 });
}
let paperGradEd = null;
const paperHex = () => (isPaperNone(state.paperColor) ? (hexKey(pv('hex-paper')) || '#ffffff') : state.paperColor);
const paperGradDef = () => {
  const d = live.paperGrad;
  return d ? Object.assign(Organica.shading.flatDef(paperHex(), {}), { type: d.type, angle: d.angle, stops: d.stops.slice(), pos: d.pos ? d.pos.slice() : null, colourAt: d.colourAt | 0, auto2: false, shadow: false }) : null;
};
function syncPaperGrad() {
  if (!paperReady) return;
  const d = live.paperGrad;
  if (!paperGradEd && d && Organica.shadeEditor) {
    paperGradEd = Organica.shadeEditor.mount(ctrl('paper-grad-editor'), {
      hex: paperHex(), def: paperGradDef(), ctx: {}, parts: ['gradient'], section: false, flat: false,
      onColourStop: () => ctrl('sw-paper').click(),
      onChange: g => {
        if (!g || !live.paperGrad) return;
        Object.assign(live.paperGrad, { type: g.type === 'radial' ? 'radial' : 'linear', angle: g.angle, stops: g.stops.slice(0, 8), pos: g.pos ? g.pos.slice() : null, colourAt: g.colourAt | 0 });
        syncPaperGradRows(); onAppearanceChange();
      },
    });
  } else if (paperGradEd && d) paperGradEd.set({ hex: paperHex(), def: paperGradDef() });
  syncPaperGradRows();
}
function syncPaperGradRows() {
  const d = live.paperGrad, radial = !!(d && d.type === 'radial');
  ['gradradius', 'gradcx', 'gradcy'].forEach(k => { ctrl('paper-' + k + '-row').hidden = !radial; });
  if (!d) return;
  [['gradradius', d.radius], ['gradcx', d.cx], ['gradcy', d.cy]].forEach(([k, v]) => {
    const r = ctrl('rg-paper-' + k);
    if (document.activeElement !== r && +r.value !== +v) { r.value = v; r.dispatchEvent(new Event('input')); }
    ctrl('v-paper-' + k).textContent = v;
  });
}
[['gradradius', 'radius'], ['gradcx', 'cx'], ['gradcy', 'cy']].forEach(([k, key]) => ctrl('rg-paper-' + k).addEventListener('input', e => {
  ctrl('v-paper-' + k).textContent = e.target.value;
  if (!live.paperGrad || +live.paperGrad[key] === +e.target.value) return;
  live.paperGrad[key] = +e.target.value; onAppearanceChange();
}));
paperReady = true;
syncPaperGrad();
// Transparent paper (state.paperColor === 'none'): the checkerboard button next to
// Paper. The swatch keeps the last colour, so switching it off gives that colour back.
export function syncPaperClearUI() {
  const on = isPaperNone(state.paperColor);
  ctrl('btn-paper-clear').setAttribute('aria-pressed', String(on));
  ctrl('btn-paper-clear').classList.toggle('is-on', on);
  document.body.classList.toggle('paper-clear', on);
  if (paperReady) paperSwatch.setGradientDisabled(on);   // Transparent: no gradient, its state kept (O-146)
}
// Every place that restores a saved paper goes through here (a colour or 'none').
export function setPaperUI(c) {
  if (isPaperNone(c)) { state.paperColor = PAPER_NONE; syncPaperClearUI(); repaintPaper(); }
  else paperSwatch.set(c);
}
ctrl('btn-paper-clear').addEventListener('click', () => {
  if (isPaperNone(state.paperColor)) paperSwatch.set(hexKey(pv('hex-paper')) || '#ffffff');
  else setPaperUI(PAPER_NONE);
});
syncPaperClearUI();

// Rule › Axes (Tropism Phase 1): Turns = the angle toggles + Free angles (06-component-ui.js); Step and How many are
// plain sliders; Angles and Sizes are the two-handle sliders built in syncAxisValuesUI. #chk-axis-rotation is hidden —
// set from the chips, or by a script / test (its change redraws the chips).
ctrl('chk-axis-rotation').addEventListener('change', () => { turnsChanged(); });
['rg-turn-upto', 'rg-turn-every'].forEach(id => ctrl(id).addEventListener('input', () => turnsChanged()));
ctrl('chk-axis-flip').addEventListener('change', () => { syncExhaustiveHint(); syncRuleAxisNote(); });
ctrl('chk-axis-scale').addEventListener('change', e => {
  ctrl('scale-values-block').hidden = !e.target.checked;
  syncExhaustiveHint(); syncRuleAxisNote();
});
[['rg-scale-small', 'v-scale-small'], ['rg-scale-medium', 'v-scale-medium'], ['rg-scale-large', 'v-scale-large']].forEach(([rangeId, valId]) => {
  ctrl(rangeId).addEventListener('input', e => { ctrl(valId).textContent = e.target.value; syncExhaustiveHint(); });
});
syncAxisValuesUI(true);
syncRuleAxesUI();

ctrl('sel-rule').addEventListener('change', syncRuleUI);
ctrl('seg-mirror-line').addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b && b.getAttribute('aria-disabled') !== 'true') setMirrorLine(b.dataset.line); });
ctrl('rhythm-beat').addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b) turnRhythmStep(+b.dataset.step); });
ctrl('btn-rhythm-beat-remove').addEventListener('click', () => resizeRhythmBeat(-1));
ctrl('btn-rhythm-beat-add').addEventListener('click', () => resizeRhythmBeat(1));
ctrl('seg-mirror-span').addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b && b.getAttribute('aria-disabled') !== 'true') setMirrorSpan(b.dataset.span); });
// Clip to cell (Component, Oct 12, 2026): each cell cut to its own frame — kept with the edited Element's Generated components
ctrl('chk-component-clip').addEventListener('change', e => { state.componentClip = e.target.checked; ctrl('btn-component-view-clip').setAttribute('aria-pressed', String(state.componentClip)); renderGallery(); if (state.componentEditMode) renderComponentEditCanvas(); });
ctrl('btn-component-view-clip').addEventListener('click', () => { const c = ctrl('chk-component-clip'); c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); });
// Light: the whole Element's box (default, no key saved) or each layer's own (Nov 20, 2026)
ctrl('seg-layer-light').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn'), L = state.layers;
  if (!b || !L || (L.light === 'layer') === (b.dataset.v === 'layer')) return;
  if (b.dataset.v === 'layer') L.light = 'layer'; else delete L.light;
  layersChanged();
});
ctrl('chk-layer-inks').addEventListener('change', e => {
  const L = state.layers;   // a divided Element keeps its own switch on its Division (saved with it)
  if (L && L.parts) { if (e.target.checked) L.parts.layerInks = true; else delete L.parts.layerInks; }
  syncColourGroupRules();   // the colour group rules are on only with the variants
  if (pv('sel-rule') === 'exhaustive') syncExhaustiveHint();
});
// Generate components (floatbar): blocked = a notice with the reason, as Symbol's Fill the grid; a change in the Grid /
// Rule sections (Axes included) or the cell shape lights its dot (syncGenerateButton, after the section's own handlers)
ctrl('btn-generate').addEventListener('click', () => {
  const why = generateBlock();
  if (why) { Organica.notice(why.replace(/^./, c => c.toUpperCase()), { kind: 'info' }); return; }
  if (state.activeTier === 'element' && live.stepFocus !== 'component') { live.stepFocus = 'component'; syncStepFocus(); }   // the new Components and their Rule in view (DS CONSULT, Dec 4, 2026)
  generate();   // the edited Element only — each Element has its own Rule (Oct 27, 2026; every Element on the board from Oct 23)
  if (pv('sel-rule') !== 'manual') runComponentArrival();   // Symbol's arrival on the new Components — the button's, as Fill the grid's (08-symbol-grid.js)
});
{
  let genSyncRaf = 0;
  const later = () => { cancelAnimationFrame(genSyncRaf); genSyncRaf = requestAnimationFrame(() => { syncGenerateButton(); rulePicker.refresh(); syncRuleSaveUI(); }); };   // a rule control changed: Custom / a saved rule's name
  const block = document.querySelector('.tier-block[data-tier="component"]');
  ['pointerdown', 'keydown'].forEach(ev => block.addEventListener(ev, noteGenerateReference, true));   // before any change lands
  ['input', 'change', 'click'].forEach(ev => block.addEventListener(ev, later));
}
syncGenerateButton();
ctrl('btn-save-rule').addEventListener('click', saveRule);
syncUserRules();
RULES.pull && RULES.pull().then(syncUserRules).catch(() => {});
RULES.onSync && RULES.onSync(syncUserRules);
ctrl('seg-split-quadrant').addEventListener('click', e => {
  const b = e.target.closest('.seg-btn'); if (!b) return;
  if (b.dataset.q === 'whole') splitElementReset(); else toggleSplitQuadrant(b.dataset.q);
});
ctrl('chk-split-grid').addEventListener('change', renderSeedPreview);
// A strip tile shows that view on the big canvas (its save circle keeps its own click).
ctrl('seed-preview').addEventListener('click', e => {
  if (e.target.closest('.fvs-thumb-quicksave')) return;
  const t = e.target.closest('.fvs-seed-tile[data-view]');
  if (t) setElementView(+t.dataset.view);
});
ctrl('btn-split-save').addEventListener('click', savePieceAsSeed);
ctrl('btn-seed-random').addEventListener('click', () => { ctrl('num-seed').value = Math.floor(Math.random() * 1e6); });

Organica.popover(ctrl('btn-export'), ctrl('export-popover'));
export function exportByTier(format) {
  if (state.activeTier === 'figure') return exportByTierName(state.figureTier || 'symbol', format);
  return exportByTierName(state.activeTier, format);
}
// On the Element step Export follows the last thing clicked on the board: the Element, or one of its Components.
// The Element step is contextual (Diego, Dec 4, 2026: "quando seleziono element voglio vedere la floatbar di element e
// la colonna destra di element, lo stesso per component"; design-system CONSULT the same day): live.stepFocus — the
// last thing pressed on the board, the Element (its sheet, its Views) or its Components (a candidate, the area, its
// label) — picks the panel block (.tier-block.active), the floatbar's groups (hidden) and the state line at the
// panel's top (the board's own labels: ‹name› / ‹name› · Generated components). Always there: Board, Cell shape,
// Generate, the Palette. The panel keeps its scroll per focus. Component Edit and the other steps keep their own.
const focusScroll = { element: 0, component: 0 };
let shownFocus = null;
const focusName = () => { const e = (state.elements || []).find(x => x.id === state.activeElement); return (e && e.name) || 'Element'; };
export function syncStepFocus() {
  const on = state.activeTier === 'element' && !state.componentEditMode;
  const f = live.stepFocus === 'component' ? 'component' : 'element', panel = ctrl('panel');
  ctrl('element-focus-state-section').hidden = !on;
  if (!on) { shownFocus = null; ctrl('btn-component-view-outline').hidden = false; return; }   // Component Edit keeps its Show grid
  const comp = f === 'component';
  if (shownFocus && shownFocus !== f) focusScroll[shownFocus] = panel.scrollTop;
  document.querySelectorAll('.tier-block[data-tier="element"], .tier-block[data-tier="component"]').forEach(b => b.classList.toggle('active', b.dataset.tier === f));
  ctrl('fb-element-actions').hidden = comp;   // View (Show as tile, Snap) · Element (Reset, Upload SVG)
  ctrl('btn-component-view-outline').hidden = !comp;   // Show grid: over the Components
  ctrl('fb-component-generate-sep').hidden = !comp;   // Generate is the last of the Element's: no separator of its own
  const txt = comp ? `${focusName()} · Generated components` : focusName(), line = ctrl('element-focus-state');
  if (line.textContent !== txt) line.textContent = txt;   // role=status: said once per change, not on every press
  if (shownFocus !== f) { const was = shownFocus; shownFocus = f; if (was) panel.scrollTop = focusScroll[f]; }
  // a control that had the keyboard focus and is now hidden: the focus goes to the board, not lost to the page
  const a = document.activeElement;
  if (a && a !== document.body && (a.closest('#panel') || a.closest('.org-floatbar')) && !a.getClientRects().length) document.querySelector('.fvs-board-stage[data-board="element"]').focus({ preventScroll: true });
  syncExportHint();
}
export function syncExportHint() { ctrl('export-hint').textContent = STEP_EXPORT_HINTS[exportsComponent() ? 'component' : state.activeTier] || STEP_EXPORT_HINTS.component; }
export function exportByTierName(tier, format) {
  if (tier === 'symbol') return exportSymbol(format);
  if (tier === 'grid') return exportFvsGrid(format);
  if (tier === 'element' && !(state.activeTier === 'element' && exportsComponent())) return exportElement(format);
  return exportSelected(format);
}
// Set a control and fire its event, as a user edit would (Split, Figure recipes).
export function fireInput(id, v) { const e = ctrl(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }
export function fireChange(id, v) { const e = ctrl(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }
