// Flexible Visual System · engine/15-export-library-view — the engine part of 15-export-library-view.js: model + logic, no DOM UI.
// Uses no panel control, page element or timer — only the model (state, the saved-item stores), pure Organica maths
// and the offscreen measuring helpers. Chosen mechanically at the split (Oct 2026); check.py "fvs engine" keeps it so. Map: docs/FVS.md §11.
import {
  live, pv, state
} from './00-core.js';
import {
  frameDims, splitPaperScope
} from './01-geometry.js';
import {
  getSeed
} from './02-seed-ui.js';
import {
  gridOf
} from './03-rules.js';
import {
  ELEMENT_LIB, buildComponentItems, genesisTileForms, getElementAppearance, savedElementThumb,
  withAppearance
} from './04-appearance.js';
import {
  buildComponentSVG, buildSeedPreviewSVG, matrixOfTransform
} from './05-render-component.js';
import {
  getSelectedComponent
} from './06-component-ui.js';
import {
  LIBRARY, hexKey, libraryNames, shownElementNames
} from './07-library.js';
import {
  buildFvsGridSVG, getSymbolGrid
} from './08-symbol-grid.js';
import {
  buildSymbolSVG
} from './09-symbol-render.js';
import {
  componentThumbSVG
} from './10-suggest.js';
import {
  ASSET_LIBRARY, SYMBOL_LIBRARY, assetThumbSVG, symbolEntryThumbSVG
} from './11-symbol-ui.js';
import { hooks, provide } from '../hooks.js';
// Names earlier files reach at run time (hooks.*) — live getters.
provide({
  railPatch: () => railPatch, svgInnerOf: () => svgInnerOf
});
export const DEFAULT_VARIANTS = [
  { style: 'fill', ink: '#0a9a3e', strokeW: 4, paper: null },
  { style: 'stroke', ink: '#e8321e', strokeW: 5, paper: null },
];
// Recolour by string on the finished SVG: every fill/stroke that is not
// "none" or the paper colour becomes `ink`. Works for every tier alike.
export function recolourSVG(svg, ink, paper) {
  const p = hexKey(paper);
  return svg.replace(/(fill|stroke)="(#[0-9a-fA-F]{3,8})"/g, (m, attr, c) => hexKey(c) === p ? m : `${attr}="${ink}"`);
}
// Output pipeline shared by Variants and Plates: raw tier SVG → (Print mode:
// physical-mm wrapper with bleed, crop marks, and — plates only — registration
// marks) → SVG blob, or a rasterised PNG (screen: base×scale; print: exact
// px from the panel's size/DPI, with the DPI written into the file).
export function svgBaseDims(svg) { const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); return m ? { w: parseFloat(m[1]), h: parseFloat(m[2]) } : { w: 400, h: 400 }; }
export function svgInnerOf(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''); }
// Plates: one black-on-transparent SVG per palette colour. Only the
// shapes painted in ink i survive; every other palette colour → none.
// Covered ink is cut out (Oct 26, 2026 — plan Phase 4, Tile): where a cell, a Paper or another ink is drawn over ink i, it
// does not print in plate i — the screen's Normal order. The drawing becomes a mask (ink i white, every other paint —
// the other inks, a nested Paper — black, in the drawing's own order) over one black rect. Multiply (overprint) and a
// raster photo keep the plain plate: each ink whole, the other inks gone. A <mask> / <clipPath> already in the drawing
// is left as it is (its black and white are its own).
// The inks a plate export separates and one plate of them: shared since Nov 21, 2026 (shared/plate-export.js,
// Organica.plateExport.inksOf / plateSVG — promoted from here). FVS's drawings cover what is below when they carry
// data-fvs-overlap: then a plate is a knock-out mask.
export function plateInks(svg, colors, paper) { return Organica.plateExport.inksOf(svg, colors, paper); }
export function plateSVG(svg, colors, i, paper) { return Organica.plateExport.plateSVG(svg, colors, i, paper, { knockout: /data-fvs-overlap/.test(svg) }); }
// What a click on a tile does depends on the tab: the aria-label says which.
export function railTileVerb(kind) {
  const t = state.activeTier;
  if (live.railCompose && kind === 'set') return 'Arrange Set in the selected cells —';   // O-54
  if (live.railCompose) return kind === 'symbol' ? 'Place Symbol at the first selected cell —' : 'Place ' + (kind === 'element' ? 'Element' : 'Component') + ' in the selected cells —';   // Compose (17-figure-graph sets it)
  if (kind === 'pose') return 'Place the Element in the selected cells —';
  if (kind === 'asset') return 'Place the asset from the selected cell —';   // the Element group (Symbol step only, Oct 28, 2026)
  if (kind === 'symbol') return 'Load Symbol';
  if (t === 'symbol') return 'Place ' + (kind === 'element' ? 'Element' : 'Component') + ' in the selected cells —';
  return kind === 'element' ? 'Use Element as Paper tile —' : 'Load Component';
}
// Anything saved at all? Elements (with a tile), Components, Symbols.
export function railSavedCount() {
  const elAll = ELEMENT_LIB.read() || {};
  return shownElementNames(elAll).length + libraryNames(LIBRARY.read()).length + Object.keys(SYMBOL_LIBRARY.read() || {}).length + Object.keys(ASSET_LIBRARY.read() || {}).length;
}
// The rail toggle is aria-disabled (focusable, the reason in its label = the tooltip) when opening it
// would show nothing: nothing saved, on the Element tab (Component / Symbol keep their Save buttons there).
export function railBlock() {
  return state.activeTier === 'element' && !railSavedCount() ? 'Library rail — save an Element, a Component or a Symbol first' : '';
}
// Double-click an Element or a Component tile → open it in its own step to edit it (Diego, Oct 5, 2026).
// A tile's single click already does something (place it, use it as the Paper tile, load it), so a mouse
// click waits a moment for a possible second one instead of doing both; the keyboard (Enter, detail 0)
// and a Symbol tile (its click already opens it) act at once.
export const RAIL_DBL_MS = 220;   // under the usual double-click interval
// ── Delete — one path for the rail and the Library view (Diego, Oct 6, 2026: deleting an item never changes
// another creation). Symbols and Elements are copied into what uses them (cells copy the Element's seed,
// saved appearances freeze the Paper tile), so they go. A Component is named by saved Symbols' cells,
// Container / Mask references and the open Symbol: while any of those use it, it is kept, hidden, under a
// key of its own (so a new save can never take its name), and dropped once nothing uses it (sweepHiddenSaved).
export function componentUsage(name) {
  const cells = (state.symbolCells || []).filter(c => c && c.source === 'component' && c.componentName === name).length;
  const syms = Object.values(SYMBOL_LIBRARY.read()).filter(e => (e.cells || []).some(c => c.componentName === name)).length;
  const under = Object.entries(LIBRARY.read()).filter(([n, e]) => n !== name && e.underlyingComponentName === name).length + (state.underlyingComponentName === name ? 1 : 0);
  // the open Project's other board Symbols, and every other Project's boards (Projects, Nov 26, 2026 — fvs/js/project.js)
  const board = hooks.projectSymbolUses && hooks.projectSymbolUses((state.symbols || []).filter(s => s.id !== state.activeSymbol)).includes(name) ? 1 : 0;
  const projects = hooks.usedElsewhere ? hooks.usedElsewhere('component', name) : 0;   // not provided on a page without project.js (the rule atlas)
  return { cells, syms, under, board, projects, total: cells + syms + under + board + projects };
}
export function dupName(all, base) {
  let n = base + ' copy';
  for (let i = 2; all[n]; i++) n = base + ' copy ' + i;
  return n;
}
// ── Library view (Oct 6, 2026) — every saved Element, Component, Symbol and the Genesis seeds (the 13
// Base Seeds + the user's own) in one view over the canvas, opened from the floatbar on every tier.
// A tile's click opens / loads it (a Genesis seed becomes the Element's Shape); Rename · Duplicate ·
// SVG · PNG · Delete under it. The rail stays for dragging onto Symbol cells.
// Elements and Components: the saved Elements, then the Components (Dec 3, 2026: one Element step, a Component = an Element repeated)
export const LIBVIEW_KINDS = [['element', 'Elements and Components'], ['symbol', 'Symbols'], ['asset', 'Assets'], ['genesis', 'Seeds']];
export function libviewVerb(kind, name) {
  return kind === 'element' ? 'Edit Element ' + name : kind === 'component' ? 'Load Component ' + name
    : kind === 'symbol' ? 'Load Symbol ' + name : kind === 'asset' ? 'Place asset ' + name + ' from the selected cell' : 'Use as Element shape: ' + name;
}
// Always on (Diego, Oct 6, 2026): the Genesis seeds are always there, and the Library is where the Element picks them.
export function libviewBlock() { return ''; }
export const fileSlug = n => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
export const KIND_WORD = { element: 'Element', component: 'Component', symbol: 'Symbol', asset: 'Asset' };
// The Element step holds the Element and its Components (Dec 3, 2026): Export takes the Component when one was picked
export const exportsComponent = () => state.activeTier === 'component' || (state.activeTier === 'element' && live.stepFocus === 'component' && !!state.selectedId);
export function tierSVG() {
  const t = exportsComponent() ? 'component' : state.activeTier;
  if (t === 'symbol') return getSymbolGrid() ? buildSymbolSVG() : '';
  if (t === 'grid') return buildFvsGridSVG();
  if (t === 'element') return buildSeedPreviewSVG(getSeed(), 0, false, false, 400);
  if (t === 'figure') return hooks.figureSVGOf(state.figureTier || 'symbol');
  const comp = getSelectedComponent();
  if (!comp) return '';
  state.selectedRuleSource = comp.ruleSource;
  const grid = gridOf(comp);
  return buildComponentSVG(buildComponentItems(comp, grid), getSeed(), frameDims(grid));
}
export function renderVariant(v, transparent) {
  const prev = { colors: state.colors, paper: state.paperColor };
  const paper = prev.paper;
  if (v.paper) state.paperColor = v.paper;
  const app = { ...getElementAppearance(), fillMode: v.style, strokeW: v.strokeW, rounded: true };
  live.variantAppearance = { fillMode: v.style, strokeW: v.strokeW, rounded: true };
  state.colors = [v.ink];
  try {
    let svg = withAppearance(app, tierSVG);
    if (!svg) return '';
    const paperNow = v.paper || paper;
    svg = recolourSVG(svg, v.ink, paperNow);
    if (transparent) svg = svg.replace(new RegExp(`<rect width="[\\d.]+" height="[\\d.]+" fill="${paperNow}"/>`, 'i'), '');
    return svg;
  } finally { live.variantAppearance = null; state.colors = prev.colors; state.paperColor = prev.paper; }
}
// What a tile puts in a cell — the same patches as the Choose-content overlay.
export function railPatch(kind, name) {
  if (kind === 'component') {
    if (!LIBRARY.peek()[name]) return null;
    return { source: 'component', componentName: name, span: true, ownColors: null, ownShades: null, ownPaper: null, ownAppearance: null, colourway: null, colorsSet: undefined, rotation: 0, flipH: false, flipV: false, fitMode: live.contentOverlayFit, scale: 1, padding: 0, pad: null, anchorX: 0, anchorY: 0 };
  }
  const entry = ELEMENT_LIB.read()[name];
  if (!entry || !entry.seed) return null;
  const sp = JSON.parse(JSON.stringify(entry.seed)), o = entry.orientation || {};
  if (sp.type === 'stack') sp.layers.forEach(l => { if (l.ink == null || l.ink === 'cell') l.ink = 0; });
  // The cell carries the palette the Element was saved with (ownColors). It is used while
  // Colour by is `own` (Palette in order): its first ink for the shape, every
  // layer's ink for a stack (drawn like a Component's own palette). Any other rule colours
  // the cell like the rest. An entry saved without colours follows the rule.
  const own = entry.colors && entry.colors.length ? entry.colors.slice() : null;
  // elementName (Nov 30, 2026 — edit in context, O1): the Element it came from, so an edit made in the cell is kept as ‹name› ′
  return { source: 'seed', seedType: sp.type, seedParams: sp, elementName: name, elementMadeHere: false, color: null, ownColors: own, ownShades: own && entry.inkShades ? JSON.parse(JSON.stringify(entry.inkShades)) : null, ownPaper: entry.paperColor || null, ownAppearance: entry.appearance || null, colourway: null, colorsSet: undefined, rotation: o.rotation || 0, flipH: !!o.flipH, flipV: !!o.flipV, fitMode: live.contentOverlayFit, scale: 1, padding: 0, pad: null, anchorX: 0, anchorY: 0 };
}
export function elementInLivePaper(name) { return !!(live.paperPatternOn && pv('sel-ground-tile') === 'saved:' + name) || !!(hooks.usedElsewhere && hooks.usedElsewhere('element', name) > 0); }   // …or a Paper tile of another Project's boards (Nov 26, 2026)
export function libviewItems(kind) {
  const newest = all => (a, b) => String((all[b] || {}).savedAt || '').localeCompare(String((all[a] || {}).savedAt || ''));
  if (kind === 'element') {   // the Elements and the Components, one list (Dec 3, 2026)
    const els = ELEMENT_LIB.read(), cs = LIBRARY.read(), at = (all, n) => String((all[n] || {}).savedAt || '');
    const grid = g => (g && g.cols && g.rows ? `${g.cols} × ${g.rows}` : '');
    const newestOf = all => (a, b) => at(all, b).localeCompare(at(all, a));   // Elements first, then Components, each newest first (O-120, Dec 4, 2026)
    return [...shownElementNames(els).sort(newestOf(els)).map(n => ({ name: n, kind: 'element', svg: () => savedElementThumb(els[n]) })),
      ...libraryNames(cs).sort(newestOf(cs)).map(n => ({ name: n, kind: 'component', badge: grid(cs[n].grid), svg: () => componentThumbSVG(n) }))];
  }
  if (kind === 'component') { const all = LIBRARY.read(); return libraryNames(all).sort(newest(all)).map(n => ({ name: n, svg: () => componentThumbSVG(n) })); }
  if (kind === 'symbol') { const all = SYMBOL_LIBRARY.read(); return Object.keys(all || {}).sort(newest(all)).map(n => ({ name: n, svg: () => symbolEntryThumbSVG(all[n]) })); }
  if (kind === 'asset') { const all = ASSET_LIBRARY.read(); return Object.keys(all || {}).sort(newest(all)).map(n => ({ name: n, svg: () => assetThumbSVG(all[n]) })); }
  return genesisTileForms().map(f => ({ name: f.name || f.id, id: f.id, svg: () => String(f.svg) }));
}
// A saved item as a file: the same SVG its thumbnail draws (Paper included), or that SVG rasterised.
export function libviewSVG(kind, name) {
  if (kind === 'element') { const e = ELEMENT_LIB.read()[name]; return e ? savedElementThumb(e) : ''; }
  if (kind === 'component') return componentThumbSVG(name);
  if (kind === 'symbol') { const e = SYMBOL_LIBRARY.read()[name]; return e ? symbolEntryThumbSVG(e) : ''; }
  if (kind === 'asset') { const e = ASSET_LIBRARY.read()[name]; return e ? assetThumbSVG(e) : ''; }
  const f = genesisTileForms().find(x => x.id === name);
  return f ? String(f.svg).replace(/var\(--ink\)/g, '#000000') : '';
}

// ── Tape template (masking tape, Phase 4 — Dec 6, 2026) ─────────────────────────────────────────────────────────
// The active step's SVG drawn with its tape lines tagged (live.tagTape: data-tape = 'mask' strips cut out of what is
// below · 'cut' the shape minus the lines · 'fill' lines to paint), read back into pieces to cut: every line an outline
// (the stroke as an area), clipped to where it shows. Pure geometry in the drawing's own units (its viewBox); the UI
// sizes it in mm (Print size) and adds the legend. Strips keep the drawing's order — the order they are laid.
export function tierSVGTagged() {
  const was = live.tagTape;
  live.tagTape = true;
  try { return tierSVG(); } finally { live.tagTape = was; }
}
const GEO_TAGS = new Set(['path', 'rect', 'circle', 'ellipse']);
export function tapeTemplatePieces(svg) {
  if (!svg || svg.indexOf('data-tape=') < 0) return null;
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
  if (!root || root.nodeName !== 'svg') return null;
  const vb = (root.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  const [x0, y0, W, H] = vb.length === 4 ? vb : [0, 0, parseFloat(root.getAttribute('width')) || 0, parseFloat(root.getAttribute('height')) || 0];
  if (!(W > 0 && H > 0)) return null;
  const P = splitPaperScope(), refBy = new Map(), tagged = [], urlId = v => { const m = v && /url\(#([^)]+)\)/.exec(v); return m ? m[1] : null; };
  for (const e of root.getElementsByTagName('*')) {
    for (const a of ['mask', 'clip-path']) { const id = urlId(e.getAttribute(a)); if (id && !refBy.has(id)) refBy.set(id, e); }
    if (e.hasAttribute('data-tape')) tagged.push(e);
  }
  // an element's own coordinates → the drawing's: a mask's / clipPath's content is in the user space of what uses it
  const mc = new Map();
  const toRoot = el => {
    if (!el || el === root || el.nodeType !== 1) return new DOMMatrix();
    if (mc.has(el)) return mc.get(el);
    const def = el.nodeName === 'mask' || el.nodeName === 'clipPath';
    const m = (def ? toRoot(refBy.get(el.getAttribute('id'))) : toRoot(el.parentNode)).multiply(matrixOfTransform(el.getAttribute('transform')));
    mc.set(el, m); return m;
  };
  const pm = m => new P.Matrix(m.a, m.b, m.c, m.d, m.e, m.f);
  const shapeOf = el => {   // one geometry element as an area in the drawing's units
    let it = null; const n = k => parseFloat(el.getAttribute(k)) || 0;
    try {
      if (el.nodeName === 'path') { const d = el.getAttribute('d'); if (!d) return null; it = P.PathItem.create(d); it.remove(); }
      else if (el.nodeName === 'rect') { if (!(n('width') > 0 && n('height') > 0)) return null; it = new P.Path.Rectangle({ point: [n('x'), n('y')], size: [n('width'), n('height')], insert: false }); }
      else if (el.nodeName === 'circle') it = new P.Path.Circle({ center: [n('cx'), n('cy')], radius: n('r'), insert: false });
      else if (el.nodeName === 'ellipse') it = new P.Path.Ellipse({ center: [n('cx'), n('cy')], radius: [n('rx'), n('ry')], insert: false });
    } catch (e) { return null; }
    if (!it) return null;
    if ((el.getAttribute('fill-rule') || el.getAttribute('clip-rule')) === 'evenodd') it.fillRule = 'evenodd';
    it.transform(pm(toRoot(el)));
    return it;
  };
  const unite = list => list.filter(Boolean).reduce((a, b) => a ? a.unite(b, { insert: false }) : b, null);
  const inside = (el, stop) => { for (let p = el.parentNode; p && p !== stop; p = p.parentNode) if (/^(mask|clipPath|defs|pattern|symbol)$/.test(p.nodeName)) return true; return false; };
  const contentOf = g => unite([...g.getElementsByTagName('*')].filter(e => GEO_TAGS.has(e.nodeName) && !e.hasAttribute('data-tape') && !inside(e, g)).map(shapeOf));
  const clipOf = id => { const c = id && root.ownerDocument && [...root.getElementsByTagName('clipPath')].find(x => x.getAttribute('id') === id); return c ? unite([...c.children].filter(e => GEO_TAGS.has(e.nodeName)).map(shapeOf)) : null; };
  const canvas = new P.Path.Rectangle({ point: [x0, y0], size: [W, H], insert: false });
  const regionCache = new Map(), clipCache = new Map(), contentCache = new Map();
  // where a tagged line shows: every clip on its way up (through the element that uses its mask), ∩ the canvas; a strip
  // that cuts (mask) also ∩ what it cuts — the shapes below it
  const regionFor = (el, role) => {
    const ids = []; let masked = null;
    for (let e = el; e && e !== root && e.nodeType === 1;) {
      const c = urlId(e.getAttribute('clip-path')); if (c) ids.push(c);
      if (e.nodeName === 'mask' || e.nodeName === 'clipPath') { const r = refBy.get(e.getAttribute('id')); if (e.nodeName === 'mask' && !masked) masked = r; e = r; continue; }
      e = e.parentNode;
    }
    const key = role + '|' + ids.join(',') + '|' + (masked ? (masked.getAttribute('mask') || '') : '');
    if (regionCache.has(key)) return regionCache.get(key);
    let R = canvas;
    for (const id of ids) {
      if (!clipCache.has(id)) clipCache.set(id, clipOf(id));
      const c = clipCache.get(id); if (c) R = R.intersect(c, { insert: false });
    }
    if (role === 'mask' && masked) {
      if (!contentCache.has(masked)) contentCache.set(masked, contentOf(masked));
      const c = contentCache.get(masked); if (c) R = R.intersect(c, { insert: false });
    }
    regionCache.set(key, R); return R;
  };
  // a line's stroke as an area (the exploration's stripOutline): open → the band; closed → the ring
  const outlineOf = (pts, closed, hw) => {
    const n = pts.length, A = [], B = [];
    if (n < 2) return null;
    for (let i = 0; i < n; i++) {
      const a = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len * hw, ny = dx / len * hw;
      A.push([pts[i][0] + nx, pts[i][1] + ny]); B.push([pts[i][0] - nx, pts[i][1] - ny]);
    }
    if (closed) {
      const a = new P.Path({ segments: A, closed: true, insert: false }), b = new P.Path({ segments: B, closed: true, insert: false });
      return Math.abs(a.area) > Math.abs(b.area) ? a.subtract(b, { insert: false }) : b.subtract(a, { insert: false });
    }
    let p = new P.Path({ segments: A.concat(B.reverse()), closed: true, insert: false });
    try { p = p.unite(p, { insert: false }); } catch (e) { /* keep the raw outline */ }   // the loops a tight wave makes
    return p;
  };
  const pieces = [], outlines = new Map(), widths = new Set(), spacings = new Set();
  for (const el of tagged) {
    const role = el.getAttribute('data-tape'), d = el.getAttribute('d');
    if (!d) continue;
    const M = toRoot(el), k = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) || 1, R = regionFor(el, role);
    if (!R || R.isEmpty()) continue;
    const stroke = el.getAttribute('fill') === 'none', hw = (parseFloat(el.getAttribute('stroke-width')) || 0) / 2;
    if (stroke && !(hw > 0)) continue;
    let local; try { local = P.PathItem.create(d); local.remove(); } catch (e) { continue; }
    const kids = local.children ? local.children.slice() : [local], strips = [];
    for (const kid of kids) {
      let it;
      if (!stroke) it = kid.clone({ insert: false });   // dots: the dot is the piece
      else {
        const f = kid.clone({ insert: false }); f.flatten(Math.max(0.005, hw / 6));
        const pts = f.segments.map(sg => [sg.point.x, sg.point.y]);
        let closed = kid.closed;
        if (!closed && pts.length > 2) { const a = pts[0], b = pts[pts.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < hw * 0.05) { closed = true; pts.pop(); } }
        it = outlineOf(pts, closed, hw);
      }
      if (it) { it.transform(pm(M)); strips.push(it); }
    }
    if (stroke) widths.add(+(hw * 2 * k).toFixed(4));
    const s = parseFloat(el.getAttribute('data-tape-s')); if (s > 0) spacings.add(+(s * k).toFixed(4));
    if (role === 'cut') {   // one piece: the shape with the lines cut out
      const piece = strips.reduce((a, b) => a.subtract(b, { insert: false }), R);
      if (piece && !piece.isEmpty()) pieces.push({ role, d: piece.pathData });
    } else for (const st of strips) {
      const piece = st.intersect(R, { insert: false });
      if (piece && !piece.isEmpty() && Math.abs(piece.area) > 1e-6 * W * H) pieces.push({ role, d: piece.pathData });
    }
    if (R !== canvas) outlines.set(R.pathData, 1);
  }
  return { x0, y0, w: W, h: H, pieces, outlines: [...outlines.keys()], widths: [...widths], spacings: [...spacings] };
}
