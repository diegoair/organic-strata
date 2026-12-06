// Flexible Visual System · engine/05-render-component — the engine part of 05-render-component.js: model + logic, no DOM UI.
// Uses no panel control, page element or timer — only the model (state, the saved-item stores), pure Organica maths
// and the offscreen measuring helpers. Chosen mechanically at the split (Oct 2026); check.py "fvs engine" keeps it so. Map: docs/FVS.md §11.
import {
  colorAt, live, state
} from './00-core.js';
import {
  CELL_SHAPES, SEED_TYPES, cellAspectOf, cellLatticeCells, cellPolyOf, cellShapeOf, cellShapeStates, elementBox, importAsPaperShape, partsOf, splitPaperScope
} from './01-geometry.js';
import {
  componentRoleActive, resolvedComponentDims
} from './03-rules.js';
import {
  appearanceIsIdentity, appearanceMatrix, componentBoundaryClipContent, drawOrder, getElementAppearance, weaveCovers,
  itemH, itemW, paintPaperPatternCanvas, paperPatternSVG, patternOf, resolveItemGeo, resolveUnderlyingComponent,
  paintPhotoCanvas, photoFrameAttr, photoFrameMatrix, photoImageTag, photoOf, photoPlan,
  stretchOpts, tileAt, withAppearance
} from './04-appearance.js';
import { tapeActive, tapeArcs, tapeLines, tapeRays } from './03-tape.js';
import { hooks, provide } from '../hooks.js';
// Names earlier files reach at run time (hooks.*) — live getters.
provide({
  SEED_PREVIEW_STATES_SQUARE: () => SEED_PREVIEW_STATES_SQUARE, clipToCellShapes: () => clipToCellShapes,
  elementPathMarkup: () => elementPathMarkup, nextDrawId: () => nextDrawId, paintPath: () => paintPath,
  paintPatternCanvas: () => paintPatternCanvas, patternAttrs: () => patternAttrs,
  patternGeometry: () => patternGeometry, stackGeometry: () => stackGeometry,
  withEntryInks: () => withEntryInks
});
// ── Stack (multi-layer Element) ───────────────────────────────────────
// Each layer is a normal Element shape + a placement (Move/Scale/Rotate about
// the cell centre) + an ink + a role. Painted bottom→top: 'fill' paints,
// 'container' clips everything below it to its outline, 'mask' knocks its
// outline out of everything below it. Layers above are never affected.
export const LAYER_ROLES = { fill: 'Filled', mask: 'Mask', container: 'Subtraction mask', pattern: 'Pattern' };   // same words as the Element's Content select
export const layerPlace = l => ({ mx: 0, my: 0, scale: 1, rotate: 0, ...(l.place || {}) });
// Style, Stroke W, Rounded caps, Width and Length are per layer (`l.look`) —
// a Segment layer strokes and a stretched layer stretches without touching the
// others. Appearance Scale / Move stay Element-wide (each layer already has its
// own place). A layer saved before this has no `look`: it follows the Element's
// Style, and its Width/Length ride on the Element-wide stretch as they did then.
// An Export "Variants" row (variantAppearance) still overrides Style/Stroke W.
export const lookStretch = lk => (lk.w !== 1 || lk.l !== 1 ? ` scale(${lk.w},${lk.l})` : '');
// ── SHADING (Nov 20, 2026 — Diego: a TuneSutra palette loads "con tutti i loro shadow, grain e parametri") ──
// An ink of the Palette can carry a Gradient + Shadow (state.inkShades, hex → an Organica.shading definition).
// A filled shape of that ink draws the plates of its definition in ITS OWN box — the light falls on each shape,
// as on TuneSutra's house (Diego's answer, Nov 20) — clipped to the shape, over the shape's own flat fill.
// Every plate is one ink as a path (fill="#hex"), so plates and recolouring keep working; Soft and a smooth blend
// are one SVG gradient each (as in TuneSutra: vector, not one plate per ink). Empty map = the markup of before.
// A saved entry's shading, keyed by its colour list (the array the renderers hand to inkPaletteOverride): wherever
// an entry draws with its own colours — a Component or saved Element in a Symbol cell, SVG or canvas — its own
// shading comes with them, without threading it through every call.
const _entryShades = new WeakMap();
let _entryCasts = false;   // a saved entry's shading casts outside: a Symbol / Figure then draws every kind of cast pass
export function registerEntryShades(colors, shades) {
  if (colors && typeof colors === 'object' && shades) {
    _entryShades.set(colors, shades);
    if (!_entryCasts && typeof Organica !== 'undefined' && Organica.shading && Object.keys(shades).some(k => Organica.shading.castOf(shades[k]))) _entryCasts = true;
  }
  return colors;
}
// Another set of colours in the same places — a colourway, a Palette node's colours: colour n takes the shading of
// colour n of the palette it came from, moved onto the new colour (Diego, Nov 20, 2026: the palette arrives whole,
// so its recolourings keep its shading). `from` = hex → definition (an entry's own, or the live Palette's).
// Memoised on the new colour list (the same array is drawn every frame).
const _followMemo = new WeakMap();
export function shadesFollow(fromColors, from, toColors) {
  if (!toColors || typeof toColors !== 'object' || !fromColors || !from || typeof Organica === 'undefined' || !Organica.shading) return null;
  const key = fromColors.join('') + '|' + JSON.stringify(from), hit = _followMemo.get(toColors);
  if (hit && hit.key === key) return hit.map;
  const map = {};
  toColors.forEach((hex, i) => {
    const src = fromColors[i] && from[String(fromColors[i]).toLowerCase()];
    if (src && hex) map[String(hex).toLowerCase()] = Organica.shading.withColour(JSON.parse(JSON.stringify(src)), String(hex).toLowerCase());
  });
  const out = Object.keys(map).length ? map : null;
  _followMemo.set(toColors, { key, map: out });
  return out;
}
export function inkShade(hex) {
  const m = live.inkShadesOverride || (live.inkPaletteOverride && _entryShades.get(live.inkPaletteOverride)) || state.inkShades;
  if (!m || !hex || typeof Organica === 'undefined' || !Organica.shading) return null;
  return m[String(hex).toLowerCase()] || null;
}
const _shadeCtxCache = { key: null, ctx: null };
function shadeCtx() {
  const pal = live.inkPaletteOverride || state.colors, paper = state.paperColor && state.paperColor !== 'none' ? state.paperColor : '#ffffff';
  const key = pal.join('') + paper;
  if (_shadeCtxCache.key !== key) {
    const C = Organica.color;
    _shadeCtxCache.key = key;
    _shadeCtxCache.ctx = { tints: [].concat.apply([], pal.map(h => C.scale(h).map(st => st.hex))), paper };
  }
  return _shadeCtxCache.ctx;
}
// The plates a shape of `hex` draws over its own fill: the first stop's plate is the shape's fill itself (unless
// Reverse moved another colour there), so it is left out — TuneSutra's shapeInks.
function shadePlatesFor(def, hex, w, h, at) {
  const S = Organica.shading, own = String(hex).toLowerCase();
  const ctx = at ? Object.assign({}, shadeCtx(), { sheet: at.sheet, origin: { x: at.x, y: at.y } }) : shadeCtx();
  return S.plates(def, w, h, ctx).filter((pl, i) => i > 0 || String(pl.hex).toLowerCase() !== own);
}
// Wash over All the shapes (Diego, Nov 21, 2026: "posso decidere se questo effetto wash in FVS può essere applicato ad un
// elemento o componente intero"): in a Component (drawComponentCanvas / buildComponentSVGBody set live.washSheet =
// { w, h, m }) a wash spanning the sheet is ONE wash over the whole Component frame, every cell cutting its piece — the
// cells turn, flip and scale, the wash does not. The shape's box goes through local → Component (L2C), its plates are
// laid out there, and drawn back through the inverse. Elsewhere (the Element, a Symbol's own drawing) it is the shape's
// own wash — with Light › Whole element that is already one wash across the Element.
function washAcross(def, box, L2C) {
  const W = live.washSheet;
  if (!W || !L2C || !Organica.shading.isField(def) || Organica.shading.fieldParams(def).span !== 'sheet') return null;
  const pts = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]].map(([x, y]) => L2C.transformPoint(new DOMPoint(x, y)));
  const x0 = Math.min(...pts.map(q => q.x)), y0 = Math.min(...pts.map(q => q.y)), x1 = Math.max(...pts.map(q => q.x)), y1 = Math.max(...pts.map(q => q.y));
  if (!(x1 - x0 > 0 && y1 - y0 > 0)) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, sheet: { x: 0, y: 0, w: W.w, h: W.h } };
}
// The local (shape-parent) → Component matrix of an SVG overlay: the cell's transform (live.washSheet.cell), then the
// Element's stretch — the overlay sits inside the stretch group.
function svgL2C() {
  const W = live.washSheet;
  if (!W || !W.cell) return null;
  const a = getElementAppearance();
  return appearanceIsIdentity(a) ? W.cell : W.cell.multiply(appearanceMatrix(a));
}
const matAttr = m => `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(v => +v.toFixed(5)).join(' ')})`;
// A shape's box in its parent's units: its path through `build(m)` (a Paper matrix). Cached by key.
const _shapeBoxCache = new Map();
function shapeBox(key, d, build) {
  if (_shapeBoxCache.has(key)) return _shapeBoxCache.get(key);
  let b = null;
  try {
    const scope = splitPaperScope(), cp = new scope.CompoundPath(d), m = new scope.Matrix();
    build(m); cp.transform(m);
    const r = cp.bounds; cp.remove();
    if (r.width > 0 && r.height > 0) b = { x: r.x, y: r.y, w: r.width, h: r.height };
  } catch (e) { b = null; }
  if (_shapeBoxCache.size > 200) _shapeBoxCache.clear();
  _shapeBoxCache.set(key, b);
  return b;
}
function normBox(geo) {
  return shapeBox('n|' + geo.normTx + ',' + geo.normTy + ',' + geo.normScale + '|' + geo.d, geo.d, m => { m.translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale); m.scale(geo.normScale); });
}
function layerBox(l, g) {
  const pl = layerPlace(l), lk = layerLook(l, {});
  return shapeBox('l|' + [pl.mx, pl.my, pl.rotate, pl.scale, lk.w, lk.l, g.normTx, g.normTy, g.normScale].join(',') + '|' + g.d, g.d, m => {
    m.translate(50 + pl.mx, 50 + pl.my); m.rotate(pl.rotate); m.scale(pl.scale); m.scale(lk.w, lk.l); m.translate(-50, -50);
    m.translate(g.normTx * g.normScale, g.normTy * g.normScale); m.scale(g.normScale);
  });
}
// The box a stack layer's shading is laid out in: the whole Element's (its placed union, geo.d — one light across
// every layer and part), or with Light › Each layer the layer's own.
function stackShadeBox(geo, l, g) {
  return geo.light === 'layer' ? layerBox(l, g) : shapeBox('e|' + geo.d, geo.d, () => {});
}
// SVG: the plates in the shape's box, clipped to the shape (its path with transform t, in the same parent space).
function shadeOverlaySVG(hex, d, t, fillRule, box) {
  const def = inkShade(hex);
  if (!def || !box || !Organica.shading.shadesInside(def)) return '';
  const L2C = svgL2C(), at = washAcross(def, box, L2C), b = at || box;
  const plates = shadePlatesFor(def, hex, b.w, b.h, at);
  if (!plates.some(p => p.d)) return '';
  const id = 'shd' + nextDrawId(), inner = `<g transform="translate(${r2(b.x)},${r2(b.y)})">${Organica.shading.platesSVG(plates, id)}</g>`;
  return `<clipPath id="${id}"><path d="${d}"${t ? ` transform="${t}"` : ''}${fillRule ? ` clip-rule="${fillRule}"` : ''}/></clipPath>`
    + `<g clip-path="url(#${id})">${at ? `<g transform="${matAttr(L2C.inverse())}">${inner}</g>` : inner}</g>`;
}
// Canvas: ctx already clipped to the shape; `box` the parent-space transform the box is measured in.
function shadeOverlayCanvas(ctx, hex, parent, box) {
  const def = inkShade(hex);
  if (!def || !box || !Organica.shading.shadesInside(def)) return;
  const W = live.washSheet, at = W && W.m ? washAcross(def, box, W.m.inverse().multiply(parent)) : null;
  if (at) { ctx.setTransform(W.m.translate(at.x, at.y)); Organica.shading.drawPlates(ctx, shadePlatesFor(def, hex, at.w, at.h, at)); return; }
  ctx.setTransform(parent.translate(box.x, box.y));
  Organica.shading.drawPlates(ctx, shadePlatesFor(def, hex, box.w, box.h));
}
// ── CAST (Nov 22, 2026 — Diego: "Shadow non sono interne ma anche esterne"; test page explorations/cast-shadow/) ──
// A shaded ink whose Place is Outside / Both casts its Shadow outside the shape (Organica.shading CAST): drawn in the
// shape's own frame — the frame its inside shadow uses — so the light turns with the cell (Diego chose "Turns with the
// cell"). Its reach is a % of that shadow's box diagonal. What a paint call draws is live.castPass:
//   null           all in place: a shape's cast right before it; in a stack the casts that fall on the Paper all
//                  before the first layer, those that fall on the shapes before their own layer
//   { fall, edge } only the casts that fall and stop so — a Component's passes (drawItemsPlain, buildComponentSVGBody)
//   'none'         no cast: the shapes, after their passes
const _castPolyCache = new Map();
// The outline flattened, in its parent's frame (`build` the Paper matrix, as shapeBox), cached by key
function castPolys(key, d, build) {
  if (_castPolyCache.has(key)) return _castPolyCache.get(key);
  let out = null;
  try {
    const scope = splitPaperScope(), cp = new scope.CompoundPath(d), m = new scope.Matrix();
    build(m); cp.transform(m);
    const leaves = cp.children && cp.children.length ? cp.children : [cp];
    out = leaves.map(l => { const c = l.clone({ insert: false }); try { c.flatten(0.4); } catch (e) { /* straight */ } const pts = c.segments.map(sg => [sg.point.x, sg.point.y]); c.remove(); return pts; }).filter(q => q.length > 2);
    cp.remove();
  } catch (e) { out = null; }
  if (_castPolyCache.size > 200) _castPolyCache.clear();
  _castPolyCache.set(key, out);
  return out;
}
const castShapeOnly = () => !(live.castPass && typeof live.castPass === 'object');   // false in a cast pass: no shape
// The ink's definition when its cast is drawn here: `at` 'first' (before a stack's first layer / a lone shape) | 'own'
// (right before its own layer)
function castNow(ink, at) {
  const def = inkShade(ink), S = typeof Organica !== 'undefined' && Organica.shading;
  if (!def || !S || !S.castOf(def)) return null;
  const P = S.castParams(def), pass = live.castPass;
  if (pass === 'none') return null;
  if (pass) return at === 'first' && P.fall === pass.fall && P.edge === pass.edge ? def : null;
  return (at === 'first' ? P.fall === 'paper' : P.fall === 'shapes') ? def : null;
}
const castReach = (def, box) => Organica.shading.castParams(def).reach / 100 * Math.hypot(box.w, box.h);
function castSVGFor(def, ink, polys, box) {
  return polys && box ? Organica.shading.castSVG(def, ink, polys, { reach: castReach(def, box), ctx: shadeCtx(), idPrefix: 'cst' + nextDrawId() }) : '';
}
function castCanvasFor(ctx, def, ink, polys, box) {
  if (polys && box) Organica.shading.castCanvas(ctx, def, ink, polys, { reach: castReach(def, box), ctx: shadeCtx() });
}
// A stack layer's outline in the Element box (layerBox's matrix) · a lone shape's in its stretch frame (normBox's)
function layerPolys(l, g) {
  const pl = layerPlace(l), lk = layerLook(l, {});
  return castPolys('l|' + [pl.mx, pl.my, pl.rotate, pl.scale, lk.w, lk.l, g.normTx, g.normTy, g.normScale].join(',') + '|' + g.d, g.d, m => {
    m.translate(50 + pl.mx, 50 + pl.my); m.rotate(pl.rotate); m.scale(pl.scale); m.scale(lk.w, lk.l); m.translate(-50, -50);
    m.translate(g.normTx * g.normScale, g.normTy * g.normScale); m.scale(g.normScale);
  });
}
function normPolys(geo) {
  return castPolys('n|' + geo.normTx + ',' + geo.normTy + ',' + geo.normScale + '|' + geo.d, geo.d, m => { m.translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale); m.scale(geo.normScale); });
}
// A filled stack layer that casts: its ink, or null
function castLayerInk(l, color, a) {
  if ((l.role || 'fill') !== 'fill' || !l.geo || !l.geo.d) return null;
  const lk = layerLook(l, a);
  return lk.fillMode === 'fill' ? layerInkColor(l, color) : null;
}
// The kinds of cast the current inks make ([{ fall, edge }]), or null — a Component draws one pass for each
export function castKinds() {
  const m = live.inkShadesOverride || (live.inkPaletteOverride && _entryShades.get(live.inkPaletteOverride)) || state.inkShades;
  if (!m || typeof Organica === 'undefined' || !Organica.shading) return null;
  const seen = {}, out = [];
  Object.keys(m).forEach(k => {
    if (!Organica.shading.castOf(m[k])) return;
    const P = Organica.shading.castParams(m[k]), key = P.fall + '|' + P.edge;
    if (!seen[key]) { seen[key] = 1; out.push({ fall: P.fall, edge: P.edge }); }
  });
  return out.length ? out : null;
}
// Where the drawing mixes entries with their own shading (a Symbol, a Figure): every kind once any entry casts
const ALL_CAST_KINDS = [{ fall: 'paper', edge: 'spill' }, { fall: 'paper', edge: 'cell' }, { fall: 'shapes', edge: 'spill' }, { fall: 'shapes', edge: 'cell' }];
export function castKindsAll() { return _entryCasts ? ALL_CAST_KINDS : castKinds(); }
export const _stackFlatCache = new Map();
// ── Pattern fill (test) ──────────────────────────────────────────────
// Lines / Crosshatch / Dots / Concentric as plain vector geometry in the
// Element's own 0..100 box — clipped to a shape (Style = Pattern) or to the
// layers below (a Pattern layer). Real paths, no <pattern>/bitmap, so an SVG
// export stays one ink per path for print. Anchored at the box centre so the
// patterns of stacked layers line up; `ext` = the circle {cx,cy,r} to cover.
// Returns {d, mode: 'stroke'|'fill', w}.
export const _patCache = new Map();
// `shape` ({d, t}: the shape's path and its transform into the box) is only read by Contour.
export function patternGeometry(pat, ext, shape) {
  const p = patternOf(pat), s = Math.max(1, +p.patSpacing), w = Math.max(0.1, +p.patWeight);
  const r = ext.r + s, cx = ext.cx, cy = ext.cy, f = v => v.toFixed(2);
  const tape = tapeActive(p) || p.patType === 'contour';
  const key = [p.patType, s, w, p.patAngle, f(cx), f(cy), f(r)].join('|')
    + (tape ? '|' + [p.patAmp, p.patPeriod, p.patPhase, p.patIrreg, p.patOx, p.patOy, p.patSeed, p.patType === 'contour' && shape ? shape.d.length + ':' + shape.d.slice(0, 40) + (shape.t || '') : ''].join('|') : '');
  if (_patCache.has(key)) return _patCache.get(key);
  let d = '', mode = 'stroke';
  if (tape) {   // the masking tape (engine/03-tape.js); with no tape key set, the code below is the Pattern of before
    if (p.patType === 'contour') d = contourGeometry(s, ext, shape);
    else if (p.patType === 'rays') d = tapeRays(p, ext, s);
    else if (p.patType === 'concentric') d = tapeArcs(p, ext, s);
    else if (p.patType === 'crosshatch') d = tapeLines(p, ext, s, +p.patAngle) + tapeLines(p, ext, s, +p.patAngle + 90);
    else if (p.patType === 'dots') { /* dots have no tape: fall through to the plain dots below */ }
    else d = tapeLines(p, ext, s, +p.patAngle);
    if (d || p.patType !== 'dots') {
      const out = { d, mode, w, s };
      if (_patCache.size > 200) _patCache.clear();
      _patCache.set(key, out);
      return out;
    }
  }
  const lines = deg => {
    const a = deg * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const dx = cx - 50, dy = cy - 50, cn = dx * nx + dy * ny, cu = dx * ux + dy * uy;
    for (let k = Math.floor((cn - r) / s); k <= Math.ceil((cn + r) / s); k++) {
      const o = k * s, bx = 50 + nx * o, by = 50 + ny * o;
      d += `M${f(bx + ux * (cu - r))} ${f(by + uy * (cu - r))}L${f(bx + ux * (cu + r))} ${f(by + uy * (cu + r))}`;
    }
  };
  if (p.patType === 'crosshatch') { lines(p.patAngle); lines(p.patAngle + 90); }
  else if (p.patType === 'dots') {
    mode = 'fill';
    const a = p.patAngle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), rd = w / 2;
    const dx = cx - 50, dy = cy - 50, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;   // ext centre in grid space
    for (let j = Math.floor((ly - r) / s); j <= Math.ceil((ly + r) / s); j++) {
      for (let i = Math.floor((lx - r) / s); i <= Math.ceil((lx + r) / s); i++) {
        const gx = i * s, gy = j * s;
        if ((gx - lx) ** 2 + (gy - ly) ** 2 > r * r) continue;
        const x = 50 + gx * ca - gy * sa, y = 50 + gx * sa + gy * ca;
        d += `M${f(x - rd)} ${f(y)}a${f(rd)} ${f(rd)} 0 1 0 ${f(2 * rd)} 0a${f(rd)} ${f(rd)} 0 1 0 ${f(-2 * rd)} 0`;
      }
    }
  } else if (p.patType === 'concentric') {
    for (let k = 1; k * s <= r * 2; k++) { const R = k * s; d += `M${f(cx - R)} ${f(cy)}a${f(R)} ${f(R)} 0 1 0 ${f(2 * R)} 0a${f(R)} ${f(R)} 0 1 0 ${f(-2 * R)} 0`; }
  } else lines(p.patAngle);
  const out = { d, mode, w, s };
  if (_patCache.size > 200) _patCache.clear();
  _patCache.set(key, out);
  return out;
}
// `role` names what the lines do, for the Tape template (live.tagTape, export only): 'fill' lines to paint · 'mask' tape
// strips cut out of what is below · 'cut' the tape is the shape minus these lines.
export const patternAttrs = (pg, color, role) => (pg.mode === 'fill' ? `fill="${color}"` : `fill="none" stroke="${color}" stroke-width="${pg.w}" stroke-linecap="butt"`)
  + (live.tagTape ? ` data-tape="${role || 'fill'}" data-tape-s="${pg.s || 0}"` : '');
export function paintPatternCanvas(ctx, pg, color) {
  const path = new Path2D(pg.d);
  if (pg.mode === 'fill') { ctx.fillStyle = color; ctx.fill(path); }
  else { ctx.strokeStyle = color; ctx.lineWidth = pg.w; ctx.lineCap = 'butt'; ctx.stroke(path); }
}
// Contour (masking tape, Dec 5, 2026): the shape inset again and again, every Spacing — scaled copies of the shape about
// its own centre, built in the box (paper.js), so the line width stays the same on every ring. Without a shape (the
// Paper, a Pattern layer with no outline) the rings follow the box the pattern covers.
const _tfRe = /(matrix|translate|rotate|scale)\(([^)]*)\)/g;
export function matrixOfTransform(t) {   // our own transform strings → one DOMMatrix
  let m = new DOMMatrix();
  for (const [, op, args] of (t || '').matchAll(_tfRe)) {
    const v = args.split(/[\s,]+/).filter(Boolean).map(Number);
    if (op === 'translate') m = m.translate(v[0] || 0, v[1] || 0);
    else if (op === 'scale') m = m.scale(v[0], v.length > 1 ? v[1] : v[0]);
    else if (op === 'rotate') m = v.length > 2 ? m.translate(v[1], v[2]).rotate(v[0]).translate(-v[1], -v[2]) : m.rotate(v[0]);
    else m = m.multiply(new DOMMatrix(v));
  }
  return m;
}
export function contourGeometry(s, ext, shape) {
  const f = v => v.toFixed(2);
  if (!shape || !shape.d) {   // square rings around the covered circle's centre
    let d = '';
    for (let k = 0; (k + 0.5) * s < ext.r; k++) { const h = ext.r - (k + 0.5) * s; d += `M${f(ext.cx - h)} ${f(ext.cy - h)}H${f(ext.cx + h)}V${f(ext.cy + h)}H${f(ext.cx - h)}Z`; }
    return d;
  }
  const P = splitPaperScope();
  let base = null;
  try { base = P.PathItem.create(shape.d); } catch (e) { return ''; }
  base.remove();
  const m = matrixOfTransform(shape.t);
  base.transform(new P.Matrix(m.a, m.b, m.c, m.d, m.e, m.f));
  const b = base.bounds, half = Math.min(b.width, b.height) / 2, c = b.center;
  let d = '';
  for (let k = 0; (k + 0.5) * s < half; k++) {
    const ring = base.clone({ insert: false });
    ring.scale(1 - (k + 0.5) * s / half, c);
    d += ring.pathData;
  }
  return d;
}
// The circle a placed shape can reach: its 0..100 box, moved/scaled/stretched, any rotation.
export const placedExt = (mx, my, scale, w, l) => ({ cx: 50 + (mx || 0), cy: 50 + (my || 0), r: 50 * Math.SQRT2 * (scale == null ? 1 : scale) * Math.max(w || 1, l || 1) });
// A Pattern layer covers the whole Element box (in its own placed frame).
export const patternLayerFrame = pl => `translate(${(50 + pl.mx).toFixed(3)},${(50 + pl.my).toFixed(3)}) rotate(${pl.rotate}) scale(${pl.scale}) translate(-50,-50)`;
export const patternLayerExt = pl => ({ cx: 50, cy: 50, r: 100 / Math.max(0.1, pl.scale) });
export let _stackAcc = null, _cutAcc = null;
// Canvas twin of stackPathMarkup. Pure-fill stacks paint straight onto ctx;
// a container/mask needs an offscreen layer (destination-in / destination-out).
export function paintStackCanvas(ctx, geo, color) {
  const a = getElementAppearance();
  const fx = geo.layers.some(l => (l.role || 'fill') !== 'fill');
  let tc = ctx;
  if (fx) {
    const cv = ctx.canvas;
    if (!_stackAcc) _stackAcc = document.createElement('canvas');
    if (_stackAcc.width !== cv.width || _stackAcc.height !== cv.height) { _stackAcc.width = cv.width; _stackAcc.height = cv.height; }
    tc = _stackAcc.getContext('2d');
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, cv.width, cv.height);
    tc.setTransform(ctx.getTransform());
  }
  const castLayer = (l, at) => {
    const ink = castLayerInk(l, color, a), def = ink && castNow(ink, at);
    if (!def) return;
    tc.save(); castCanvasFor(tc, def, ink, layerPolys(l, l.geo), stackShadeBox(geo, l, l.geo)); tc.restore();
  };
  for (const l of geo.layers) castLayer(l, 'first');   // the casts on the Paper (or this pass's), under every layer
  if (!castShapeOnly()) { if (fx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(_stackAcc, 0, 0); ctx.restore(); } return; }
  for (const l of geo.layers) {
    const g = l.geo, role = l.role || 'fill', pl = layerPlace(l);
    const lk = layerLook(l, a);
    castLayer(l, 'own');
    if (role === 'pattern' && lk.patCut) {
      // Cut out (O-134): the shape minus the lines, erased from everything below — drawn on a scratch canvas first
      const pg = patternGeometry(lk, patternLayerExt(pl)), cv = tc.canvas;
      if (!_cutAcc) _cutAcc = document.createElement('canvas');
      if (_cutAcc.width !== cv.width || _cutAcc.height !== cv.height) { _cutAcc.width = cv.width; _cutAcc.height = cv.height; }
      const cc = _cutAcc.getContext('2d');
      cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'source-over'; cc.clearRect(0, 0, cv.width, cv.height);   // the last cell left it on destination-out
      const base = tc.getTransform();
      cc.setTransform(base); cc.fillStyle = '#000';
      if (g.d) {
        cc.translate(50 + pl.mx, 50 + pl.my); cc.rotate(pl.rotate * Math.PI / 180); cc.scale(pl.scale, pl.scale); cc.scale(lk.w, lk.l); cc.translate(-50, -50);
        cc.translate(g.normTx * g.normScale, g.normTy * g.normScale); cc.scale(g.normScale, g.normScale);
        cc.fill(new Path2D(g.d), g.fillRule || 'nonzero');
      } else cc.fillRect(-100, -100, 300, 300);
      cc.setTransform(base); cc.globalCompositeOperation = 'destination-out';
      cc.translate(50 + pl.mx, 50 + pl.my); cc.rotate(pl.rotate * Math.PI / 180); cc.scale(pl.scale, pl.scale); cc.translate(-50, -50);
      paintPatternCanvas(cc, pg, '#000');
      tc.save(); tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'destination-out'; tc.drawImage(_cutAcc, 0, 0); tc.restore();
      continue;
    }
    if (role === 'pattern') {
      // the pattern cut out of everything below (the SVG's <mask>)
      const pg = patternGeometry(lk, patternLayerExt(pl));
      tc.save();
      tc.globalCompositeOperation = 'destination-out';
      tc.translate(50 + pl.mx, 50 + pl.my); tc.rotate(pl.rotate * Math.PI / 180); tc.scale(pl.scale, pl.scale); tc.translate(-50, -50);
      paintPatternCanvas(tc, pg, '#000');
      tc.restore();
      continue;
    }
    if (!g.d) continue;
    tc.save();
    const box = tc.getTransform();   // the Element box — where a pattern fill is laid out
    tc.translate(50 + pl.mx, 50 + pl.my); tc.rotate(pl.rotate * Math.PI / 180); tc.scale(pl.scale, pl.scale); tc.scale(lk.w, lk.l); tc.translate(-50, -50);
    tc.translate(g.normTx * g.normScale, g.normTy * g.normScale); tc.scale(g.normScale, g.normScale);
    const path = new Path2D(g.d);
    if (role === 'fill' && lk.fillMode === 'pattern') {
      tc.clip(path, g.fillRule || 'nonzero');
      tc.setTransform(box);
      paintPatternCanvas(tc, patternGeometry(lk, placedExt(pl.mx, pl.my, pl.scale, lk.w, lk.l), { d: g.d, t: layerTransformAttr(l, g) }), layerInkColor(l, color));
    } else if (role === 'fill' && lk.fillMode === 'photo' && lk.photoId) {   // nothing while the photo loads
      const plan = photoPlan(lk);
      if (plan) { tc.clip(path, g.fillRule || 'nonzero'); tc.setTransform(box.multiply(photoFrameMatrix(pl.mx, pl.my, pl.rotate, pl.scale, lk.w, lk.l))); paintPhotoCanvas(tc, plan); }
    } else if (role === 'fill') {
      const ink = layerInkColor(l, color);
      const op = Organica.shapeAppearance.applyCanvasStyle(tc, { fillMode: lk.fillMode, color: ink, strokeW: lk.strokeW, rounded: lk.rounded });
      paintPath(tc, op, path, g);
      if (op === 'fill' && inkShade(ink)) { tc.clip(path, g.fillRule || 'nonzero'); shadeOverlayCanvas(tc, ink, box, stackShadeBox(geo, l, g)); }
    } else {
      tc.globalCompositeOperation = role === 'container' ? 'destination-in' : 'destination-out';
      tc.fillStyle = '#000';
      tc.fill(path, g.fillRule || 'nonzero');
    }
    tc.restore();
  }
  if (fx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(_stackAcc, 0, 0); ctx.restore(); }
}
// Fill with the geometry's own fill-rule (evenodd when Inner seed copies are on) — the canvas twin of the fill-rule attr above.
export function paintPath(ctx, op, path, geo) { if (op === 'fill') ctx.fill(path, (geo && geo.fillRule) || 'nonzero'); else ctx.stroke(path); }
export function componentGridOutlineSVG(items, size) {
  if (!state.componentGridOutline || !items.length) return '';
  const d = resolvedComponentDims(size), hx = d.w / 2, hy = d.h / 2;
  return `<g fill="none" stroke="var(--tool)" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none">` + items.map(it => it.poly
    ? `<polygon vector-effect="non-scaling-stroke" points="${it.poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}"/>`
    : `<rect vector-effect="non-scaling-stroke" x="${(hx + it.cx - itemW(it) / 2).toFixed(2)}" y="${(hy + it.cy - itemH(it) / 2).toFixed(2)}" width="${itemW(it).toFixed(2)}" height="${itemH(it).toFixed(2)}"/>`).join('') + `</g>`;
}
// Show grid, on a cell-shape lattice: the Grid shape that wraps the cells (the triangle round three packed
// circles, the hexagon round seven…) as a dashed guide — what the Component is as a whole, so its fit in a
// Symbol grid reads at a glance. The tightest polygon of that shape: per edge direction, the support of every
// cell point (max p·n), consecutive edge lines intersected; of the shape's possible orientations the one with
// the least area is the lattice's own. Screen only, never exported. → { svg, box: [x0,y0,x1,y1] } or null.
export const WRAP_NORMALS = {
  triangle: [0, 30, 60, 90].map(t => [90, 210, 330].map(a => a + t)),
  hexagon: [0, 30].map(t => [0, 60, 120, 180, 240, 300].map(a => a + t)),
  diamond: [0, 30, 60, 90, 120, 150].flatMap(a => [[a, a + 60, a + 180, a + 240], [a, a + 120, a + 180, a + 300]]),
  square: [[0, 90, 180, 270]],
};
export function gridWrapper(items, outline) {
  if (!state.componentGridOutline || !items.length || !items[0].poly || !WRAP_NORMALS[outline]) return null;
  const pts = items.flatMap(it => it.poly);
  let best = null;
  for (const set of WRAP_NORMALS[outline]) {
    const ns = set.map(a => ((a % 360) + 360) % 360).sort((x, y) => x - y).map(a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]);
    const h = ns.map(n => Math.max(...pts.map(p => p[0] * n[0] + p[1] * n[1])));
    const poly = ns.map((n, i) => {   // the corner between edge i and edge i+1
      const m = ns[(i + 1) % ns.length], hm = h[(i + 1) % ns.length], det = n[0] * m[1] - n[1] * m[0];
      return [(h[i] * m[1] - n[1] * hm) / det, (n[0] * hm - h[i] * m[0]) / det];
    });
    const area = Math.abs(poly.reduce((acc, p, i) => { const q = poly[(i + 1) % poly.length]; return acc + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    if (poly.every(p => isFinite(p[0]) && isFinite(p[1])) && (!best || area < best.area - 1e-6)) best = { poly, area };
  }
  if (!best) return null;
  const xs = best.poly.map(p => p[0]), ys = best.poly.map(p => p[1]);
  return { svg: `<polygon class="grid-wrap" points="${best.poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="var(--tool)" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" pointer-events="none"/>`,
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
// The gallery thumbnail grows its viewBox to take the wrapper in, so it never runs into its neighbours.
export function withGridWrapper(svgStr, items, outline) {
  const w = gridWrapper(items, outline);
  if (!w) return svgStr;
  const vb = (svgStr.match(/viewBox="([^"]+)"/) || [])[1];
  let out = svgStr.replace(/<\/svg>$/, w.svg + '</svg>');
  if (vb) {
    const [x, y, vw, vh] = vb.split(/[\s,]+/).map(Number), pad = 0.02 * Math.max(vw, vh);
    const x0 = Math.min(x, w.box[0] - pad), y0 = Math.min(y, w.box[1] - pad), x1 = Math.max(x + vw, w.box[2] + pad), y1 = Math.max(y + vh, w.box[3] + pad);
    out = out.replace(/viewBox="[^"]+"/, `viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${(x1 - x0).toFixed(2)} ${(y1 - y0).toFixed(2)}"`).replace(/(<svg[^>]*?)\swidth="[^"]*"\sheight="[^"]*"/, '$1');
  }
  return out;
}
export function latticeShapePath(items) {
  if (!items.length || !items[0].poly) return null;
  const p = new Path2D();
  items.forEach(it => { it.poly.forEach(([x, y], k) => (k ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); });
  return p;
}
export function r2(n) { return Math.round(n * 100) / 100; }
// The 0°/no-flip state is dropped on purpose: it's pixel-identical to the big
// canvas below (same seed, same transform, just smaller) — showing it twice added no information.
export const SEED_PREVIEW_STATES_SQUARE = [
  [0, false, false, '0°'], [90, false, false, '90°'], [180, false, false, '180°'], [270, false, false, '270°'],
  [0, true, false, 'Flip H'], [0, false, true, 'Flip V'], [0, true, true, 'Flip H+V'],
];
export const seedPreviewStates = () => cellShapeStates(state.cellShape);
// The pattern's settings are Element-wide (Appearance), never a layer's own: a look
// saved with pattern keys (Oct 3 test build) is overridden by the Element's.
// Own pattern (Dec 5, 2026 — O-135, Diego: both): a layer whose look says ownPattern keeps its own pattern keys; only
// that flag lets them win, so the stray keys of the Oct 3 test looks stay overridden.
export function layerLook(l, a) {
  const own = l.look && l.look.ownPattern;
  return { fillMode: a.fillMode, strokeW: a.strokeW, rounded: a.rounded, w: 1, l: 1, ...(l.look || {}), ...patternOf(own ? l.look : a), ...photoOf(a), ...(live.variantAppearance || {}) };
}
// place → norm-fit, as ONE transform string (a <clipPath>/<mask> child must be a bare <path>, no <g>).
export function layerTransformAttr(l, g) {
  const pl = layerPlace(l);
  return `translate(${(50 + pl.mx).toFixed(3)},${(50 + pl.my).toFixed(3)}) rotate(${pl.rotate}) scale(${pl.scale})${lookStretch(layerLook(l, {}))} translate(-50,-50)`
    + ` translate(${(g.normTx * g.normScale).toFixed(4)},${(g.normTy * g.normScale).toFixed(4)}) scale(${g.normScale.toFixed(4)})`;
}
// A saved Component draws its layers' fixed inks ("Ink 2") from ITS OWN saved palette,
// like its cell colours (entryInkAt) — never the live one.
// `shades` (hex → definition): the entry's own shading, saved with it since Nov 20, 2026. Without it the live
// Palette's shading still applies to the same inks (by hex).
export function withEntryInks(colors, fn, shades) {
  const prev = live.inkPaletteOverride, prevS = live.inkShadesOverride;
  if (colors && colors.length) live.inkPaletteOverride = colors;
  if (shades) live.inkShadesOverride = shades;
  try { return fn(); } finally { live.inkPaletteOverride = prev; live.inkShadesOverride = prevS; }
}
export function layerInkColor(l, cellColor) {
  // a variant's value: an ink, or {ink, tone} (a Tonal colour group) — the variant decides the tone (Oct 12, 2026)
  const ov = live.layerInkOverride && l.id in live.layerInkOverride ? live.layerInkOverride[l.id] : undefined;
  let ink = ov === undefined ? l.ink : (ov && typeof ov === 'object' ? ov.ink : ov);
  const tone = ov === undefined ? l.tone : (ov && typeof ov === 'object' ? ov.tone : undefined);
  if (l.part && live.partInkOverride && l.part in live.partInkOverride) ink = live.partInkOverride[l.part];   // the cell's own part colour
  if ((ink == null || ink === 'cell') && l.part && live.partStep && l.part in live.partStep.order) ink = live.partStep.base + live.partStep.order[l.part];   // parts step through the inks
  if (ink == null || ink === 'cell') return cellColor;
  const pal = live.inkPaletteOverride || state.colors;
  const hex = pal[((ink % pal.length) + pal.length) % pal.length];
  // a member of a Tonal colour group: a step of its ink's own scale (0 lightest … 9 darkest) — Oct 12, 2026
  if (tone != null && hex && Organica.color && Organica.color.scale) { const sc = Organica.color.scale(hex); return sc[Math.max(0, Math.min(sc.length - 1, tone))].hex; }
  return hex;
}
// The placed union of the FILL layers as one path (in the 0..100 space) via
// Paper.js — only feeds bbox measuring and Container/Mask boundaries.
export function stackFlatD(layers) {
  const key = JSON.stringify(layers.map(l => [l.role, layerPlace(l), ...(lookStretch(layerLook(l, {})) ? [lookStretch(layerLook(l, {}))] : []), l.geo.d, l.geo.fillRule, l.geo.normTx, l.geo.normTy, l.geo.normScale]));
  if (_stackFlatCache.has(key)) return _stackFlatCache.get(key);
  let d = '';
  try {
    const scope = splitPaperScope();
    const parts = [];
    for (const l of layers) {
      if ((l.role || 'fill') !== 'fill' || !l.geo.d) continue;
      const cp = importAsPaperShape(scope, l.geo.d, l.geo.fillRule);
      const pl = layerPlace(l), g = l.geo, m = new scope.Matrix();
      const lk = layerLook(l, {});
      m.translate(50 + pl.mx, 50 + pl.my); m.rotate(pl.rotate); m.scale(pl.scale); m.scale(lk.w, lk.l); m.translate(-50, -50);
      m.translate(g.normTx * g.normScale, g.normTy * g.normScale); m.scale(g.normScale);
      cp.transform(m);
      parts.push(cp.pathData);
      cp.remove();
    }
    d = parts.join(' ');
  } catch (e) { d = ''; }
  if (_stackFlatCache.size > 60) _stackFlatCache.clear();
  _stackFlatCache.set(key, d);
  return d;
}
export function stackGeometry(p) {
  // A hidden layer (the eye on its row) is skipped here once — every renderer,
  // export and nested Component/Symbol reads geo.layers.
  // A part layer (Element › Divide) draws its piece of the stack's source shape; a key the source no longer has draws nothing.
  // When the source cannot be divided the current way (Rhombi on 7 sides, a shape with no division), the parts
  // give way to the whole source shape in their place, in the cell's ink — never an empty Element.
  const parts = p && p.parts ? partsOf(p.parts) : null;
  let all = (p && p.layers) || [];
  if (parts && parts.reason && SEED_TYPES[p.parts.source && p.parts.source.type]) {
    const at = all.findIndex(l => l.part), whole = { id: 'whole', role: 'fill', ink: 'cell', place: { mx: 0, my: 0, scale: 1, rotate: 0 }, wholeSource: true };
    all = all.filter(l => !l.part);
    all.splice(at < 0 ? all.length : at, 0, whole);
  }
  const layers = all.filter(l => !l.hidden && (!l.part || (parts && parts.byKey[l.part])))
    .map(l => ({ ...l, geo: l.wholeSource ? SEED_TYPES[p.parts.source.type].geometry(p.parts.source) : l.part ? parts.byKey[l.part].geo : SEED_TYPES[l.seed.type].geometry(l.seed) }));
  // light: where a shaded ink's light falls — 'layer' = each layer in its own box; absent = the whole Element's box
  // (Diego, Nov 20, 2026: "di default stessa luce sull'element, … con un'opzione si può dividere per layer")
  return { d: stackFlatD(layers), normTx: 0, normTy: 0, normScale: 1, layers, ...(p && p.light === 'layer' ? { light: 'layer' } : {}) };
}
export function stackUid(geo) {
  let h = 2166136261;
  const str = JSON.stringify(geo.layers.map(l => [l.role, layerPlace(l), ...(lookStretch(layerLook(l, {})) ? [lookStretch(layerLook(l, {}))] : []), l.geo.d, l.geo.normTx, l.geo.normTy, l.geo.normScale]));
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return 'stk' + (h >>> 0).toString(36);
}
// The same per-drawing suffix for the Component Role and Symbol "Clip to cell" ids —
// both are drawn many times in one page (gallery, library, suggestions, hidden steps).
export const nextDrawId = () => 'd' + (++live._stackDrawSeq).toString(36);
export function stackPathMarkup(geo, color, forceFill) {
  const a = getElementAppearance();
  // Unique per drawing, not just per shape: url(#id) resolves to the FIRST
  // element with that id in the whole document, and the same stack is drawn
  // in many places at once — when the first copy sits in a hidden step
  // (the Element previews, display:none while on Component) its clipPath /
  // mask doesn't apply, so every Component thumbnail lost its Subtraction
  // mask / Mask. The `-<n>` suffix makes each drawing reference its own defs.
  const uid = stackUid(geo) + '-' + (++live._stackDrawSeq).toString(36);
  let out = '', first = '';
  const castLayer = (l, at) => {
    if (forceFill) return '';
    const ink = castLayerInk(l, color, a), def = ink && castNow(ink, at);
    return def ? castSVGFor(def, ink, layerPolys(l, l.geo), stackShadeBox(geo, l, l.geo)) : '';
  };
  geo.layers.forEach(l => { first += castLayer(l, 'first'); });   // the casts on the Paper (or this pass's), under every layer
  if (!castShapeOnly()) return first && !appearanceIsIdentity(a) ? `<g transform="${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))}">${first}</g>` : first;
  geo.layers.forEach((l, i) => {
    const g = l.geo, t = layerTransformAttr(l, g), role = l.role || 'fill', id = `${uid}-${i}`;
    out += castLayer(l, 'own');
    if (role === 'pattern') {
      // a mask made of the pattern: its lines / dots are cut out of every layer below
      if (forceFill) return;   // a boundary silhouette is the shapes below, unchanged
      const lk = layerLook(l, a), pl = layerPlace(l), pg = patternGeometry(lk, patternLayerExt(pl));
      if (!pg.d) return;
      if (lk.patCut) {
        // Cut out (O-134): the tape covers the layer's own shape and the lines are cut out of it — the shape is the
        // hole, the lines keep what is below. No shape of its own: the whole box.
        const shape = g.d ? `<path d="${g.d}" transform="${t}"${g.fillRule ? ` fill-rule="${g.fillRule}"` : ''}` : `<rect x="-100" y="-100" width="300" height="300"`;
        out = `<clipPath id="${id}c">${shape}/></clipPath><mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300"><rect x="-100" y="-100" width="300" height="300" fill="white"/>`
          + `${shape} fill="black"/><g clip-path="url(#${id}c)"><g transform="${patternLayerFrame(pl)}"><path d="${pg.d}" ${patternAttrs(pg, 'white', 'cut')}/></g></g></mask><g mask="url(#${id})">${out}</g>`;
        return;
      }
      out = `<mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300"><rect x="-100" y="-100" width="300" height="300" fill="white"/>`
        + `<g transform="${patternLayerFrame(pl)}"><path d="${pg.d}" ${patternAttrs(pg, 'black', 'mask')}/></g></mask><g mask="url(#${id})">${out}</g>`;
      return;
    }
    if (!g.d) return;
    if (role === 'container') {
      out = `<clipPath id="${id}"><path d="${g.d}" transform="${t}"${g.fillRule ? ` clip-rule="${g.fillRule}"` : ''}/></clipPath><g clip-path="url(#${id})">${out}</g>`;
    } else if (role === 'mask') {
      out = `<mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="300" height="300"><rect x="-100" y="-100" width="300" height="300" fill="white"/>`
        + `<path d="${g.d}" transform="${t}" fill="black"${g.fillRule ? ` fill-rule="${g.fillRule}"` : ''}/></mask><g mask="url(#${id})">${out}</g>`;
    } else {
      const lk = layerLook(l, a), fm = forceFill ? 'fill' : lk.fillMode, ink = forceFill ? color : layerInkColor(l, color);
      if (fm === 'pattern') {
        const pl = layerPlace(l), pg = patternGeometry(lk, placedExt(pl.mx, pl.my, pl.scale, lk.w, lk.l), { d: g.d, t });
        out += `<clipPath id="${id}p"><path d="${g.d}" transform="${t}"${g.fillRule ? ` clip-rule="${g.fillRule}"` : ''}/></clipPath><g clip-path="url(#${id}p)"${live.tagParts && l.part ? ` data-part="${l.id}"` : ''}><path d="${pg.d}" ${patternAttrs(pg, ink)}/></g>`;
        return;
      }
      if (fm === 'photo' && lk.photoId) {   // the photo through the layer's shape; nothing while it loads
        const plan = photoPlan(lk), pl = layerPlace(l);
        if (plan) out += `<clipPath id="${id}p"><path d="${g.d}" transform="${t}"${g.fillRule ? ` clip-rule="${g.fillRule}"` : ''}/></clipPath><g clip-path="url(#${id}p)"${live.tagParts && l.part ? ` data-part="${l.id}"` : ''}><g transform="${photoFrameAttr(pl.mx, pl.my, pl.rotate, pl.scale, lk.w, lk.l)}">${photoImageTag(plan)}</g></g>`;
        return;
      }
      const attrs = Organica.shapeAppearance.styleAttrs({ fillMode: fm, color: ink, strokeW: lk.strokeW, rounded: lk.rounded });
      const tag = live.tagParts && l.part ? ` data-part="${l.id}"` : '';   // the Element canvas in Edit parts only — never an export
      out += `<g transform="${t}"${tag}><path d="${g.d}" ${attrs}${g.fillRule && fm === 'fill' ? ` fill-rule="${g.fillRule}"` : ''}/></g>`;
      if (fm === 'fill' && !forceFill && inkShade(ink)) out += shadeOverlaySVG(ink, g.d, t, g.fillRule, stackShadeBox(geo, l, g));
    }
  });
  out = first + out;
  if (appearanceIsIdentity(a)) return out;
  return `<g transform="${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))}">${out}</g>`;
}
// Style + paint one geometry on a canvas whose transform already places it —
// the single Canvas2D paint step drawItemsPlain / Symbol seed cells share.
export function paintGeoCanvas(ctx, geo, path, color) {
  if (geo.layers) { paintStackCanvas(ctx, geo, color); return; }
  const a = getElementAppearance();
  const cdef = a.fillMode === 'fill' ? (castNow(color, 'first') || castNow(color, 'own')) : null;
  if (cdef) {   // ctx = box · stretch · norm: the cast in the box · stretch frame, as the inside shadow
    ctx.save();
    ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix().translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale).scale(geo.normScale).inverse()));
    castCanvasFor(ctx, cdef, color, normPolys(geo), normBox(geo));
    ctx.restore();
  }
  if (!castShapeOnly()) return;
  if (a.fillMode === 'pattern') {
    // ctx = box · stretch · norm (the callers' order); clip there, then lay the
    // pattern out in the box itself so Width/Length don't distort its spacing.
    ctx.save();
    ctx.clip(path, (geo && geo.fillRule) || 'nonzero');
    let box = ctx.getTransform().multiply(new DOMMatrix().translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale).scale(geo.normScale).inverse());
    if (!appearanceIsIdentity(a)) box = box.multiply(appearanceMatrix(a).inverse());
    ctx.setTransform(box);
    const normT = `translate(${(geo.normTx * geo.normScale).toFixed(4)},${(geo.normTy * geo.normScale).toFixed(4)}) scale(${geo.normScale.toFixed(4)})`;
    const shapeT = appearanceIsIdentity(a) ? normT : `${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))} ${normT}`;
    paintPatternCanvas(ctx, patternGeometry(a, placedExt(a.mx, a.my, a.scale, a.w, a.l), { d: geo.d, t: shapeT }), color);
    ctx.restore();
    return;
  }
  if (a.fillMode === 'photo' && a.photoId) {   // the same box as the pattern's, the photo in its own frame; nothing while it loads
    const plan = photoPlan(a);
    if (!plan) return;
    ctx.save();
    ctx.clip(path, (geo && geo.fillRule) || 'nonzero');
    let box = ctx.getTransform().multiply(new DOMMatrix().translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale).scale(geo.normScale).inverse());
    if (!appearanceIsIdentity(a)) box = box.multiply(appearanceMatrix(a).inverse());
    ctx.setTransform(box.multiply(photoFrameMatrix(a.mx, a.my, a.rotate, a.scale, a.w, a.l)));
    paintPhotoCanvas(ctx, plan);
    ctx.restore();
    return;
  }
  const op = Organica.shapeAppearance.applyCanvasStyle(ctx, { fillMode: a.fillMode, color, strokeW: a.strokeW, rounded: a.rounded });
  paintPath(ctx, op, path, geo);
  if (op === 'fill' && inkShade(color)) {   // ctx = box · stretch · norm: the plates in the box · stretch space, the shape's norm box
    ctx.save();
    ctx.clip(path, (geo && geo.fillRule) || 'nonzero');
    const parent = ctx.getTransform().multiply(new DOMMatrix().translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale).scale(geo.normScale).inverse());
    shadeOverlayCanvas(ctx, color, parent, normBox(geo));
    ctx.restore();
  }
}
// The inner half of every per-cell/preview <g>: stretch layer (identity, and
// omitted, at w=l=1) → norm-fit layer → the styled path. `forceFill` is for
// Container/Mask boundaries, whose silhouette must stay solid regardless of
// an outline-only Style.
export function elementPathMarkup(geo, color, forceFill) {
  if (geo.layers) return stackPathMarkup(geo, color, forceFill);
  const a = getElementAppearance();
  const cdef = !forceFill && a.fillMode === 'fill' ? (castNow(color, 'first') || castNow(color, 'own')) : null;
  const cast = cdef ? castSVGFor(cdef, color, normPolys(geo), normBox(geo)) : '';
  if (!castShapeOnly()) return !cast || appearanceIsIdentity(a) ? cast : `<g transform="${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))}">${cast}</g>`;
  if (a.fillMode === 'pattern' && !forceFill) {
    // clip = the shape through stretch + norm; the pattern itself sits in the plain box
    const normT = `translate(${(geo.normTx * geo.normScale).toFixed(4)},${(geo.normTy * geo.normScale).toFixed(4)}) scale(${geo.normScale.toFixed(4)})`;
    const t = appearanceIsIdentity(a) ? normT : `${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))} ${normT}`;
    const id = 'pat' + nextDrawId(), pg = patternGeometry(a, placedExt(a.mx, a.my, a.scale, a.w, a.l), { d: geo.d, t });
    return `<clipPath id="${id}"><path d="${geo.d}" transform="${t}"${geo.fillRule ? ` clip-rule="${geo.fillRule}"` : ''}/></clipPath><g clip-path="url(#${id})"><path d="${pg.d}" ${patternAttrs(pg, color)}/></g>`;
  }
  if (a.fillMode === 'photo' && a.photoId && !forceFill) {   // the photo through the shape (its own frame, never stretched); nothing while it loads
    const plan = photoPlan(a);
    if (!plan) return '';
    const normT = `translate(${(geo.normTx * geo.normScale).toFixed(4)},${(geo.normTy * geo.normScale).toFixed(4)}) scale(${geo.normScale.toFixed(4)})`;
    const t = appearanceIsIdentity(a) ? normT : `${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))} ${normT}`;
    const id = 'pho' + nextDrawId();
    return `<clipPath id="${id}"><path d="${geo.d}" transform="${t}"${geo.fillRule ? ` clip-rule="${geo.fillRule}"` : ''}/></clipPath><g clip-path="url(#${id})"><g transform="${photoFrameAttr(a.mx, a.my, a.rotate, a.scale, a.w, a.l)}">${photoImageTag(plan)}</g></g>`;
  }
  const attrs = Organica.shapeAppearance.styleAttrs({ fillMode: forceFill ? 'fill' : a.fillMode, color, strokeW: a.strokeW, rounded: a.rounded });
  let norm = cast + `<g transform="translate(${(geo.normTx * geo.normScale).toFixed(4)},${(geo.normTy * geo.normScale).toFixed(4)}) scale(${geo.normScale.toFixed(4)})">`
    + `<path d="${geo.d}" ${attrs}${geo.fillRule && !forceFill ? ` fill-rule="${geo.fillRule}"` : ''}/></g>`;
  if (!forceFill && a.fillMode === 'fill' && inkShade(color)) {
    norm += shadeOverlaySVG(color, geo.d, `translate(${(geo.normTx * geo.normScale).toFixed(4)},${(geo.normTy * geo.normScale).toFixed(4)}) scale(${geo.normScale.toFixed(4)})`, geo.fillRule, normBox(geo));
  }
  if (appearanceIsIdentity(a)) return norm;
  return `<g transform="${Organica.shapeAppearance.stretchTransformAttr(a.w, a.l, 50, stretchOpts(a))}">${norm}</g>`;
}
// Canvas2D twin of elementPathMarkup: apply the stretch layer to the
// current transform (call after translate(-50,-50), before the norm layer).
export function applyElementStretchCanvas(ctx) {
  const a = getElementAppearance();
  if (appearanceIsIdentity(a)) return;
  ctx.transform(...(m => [m.a, m.b, m.c, m.d, m.e, m.f])(appearanceMatrix(a)));
}
// Mask's own content tolerates <g> wrapping fine (confirmed directly,
// unlike <clipPath>) — reuses the normal two-level per-item transform,
// just forcing fill="#000" (mask luminance: black = hidden = "not part of
// the boundary" is backwards from what we want here — see below, the
// KNOCKOUT reads black-on-white as the erased region, so the boundary
// shapes ARE painted black on a white base, exactly the hole we want).
export function componentBoundaryMaskContent(items, geo, half) {
  return items.filter(it => !it.empty).map(it => {
    const fit = it.cellSize / 100;
    const sx = (it.flipH ? -1 : 1) * it.scale * fit * (it.kx || 1), sy = (it.flipV ? -1 : 1) * it.scale * fit * (it.ky || 1);
    return `<g transform="translate(${(half + it.cx + (it.dx || 0)).toFixed(2)},${(half + it.cy + (it.dy || 0)).toFixed(2)}) rotate(${it.rotation}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(-50,-50)">`
      + elementPathMarkup(geo, '#000', true) + `</g>`;
  }).join('');
}
// One Component cell drawn with its own part colours / the parts stepping from its palette slot (Divide into parts,
// R3) — a no-op for every item that carries neither.
export function withItemParts(it, g, fn) {
  if (!it.partInks && it.inkSlot == null) return fn();
  const prev = [live.partInkOverride, live.partStep];
  live.partInkOverride = it.partInks || null;
  if (it.inkSlot != null && g && g.layers) {
    const order = {};
    g.layers.filter(l => l.part).forEach((l, k) => { order[l.part] = k; });
    live.partStep = { base: it.inkSlot, order };
  }
  try { return fn(); } finally { [live.partInkOverride, live.partStep] = prev; }
}
// A Component drawn LAYER BY LAYER across its cells (Diego, Oct 12, 2026): every cell's lowest layer first, then the next
// one… so a layer that reaches into the next cell stays under that cell's upper layers (drawn cell by cell, a pink
// square moved up out of its cell covered half of the neighbour's hexagon — it looked like the layer order changing with
// the turn). Only for a stack of plain Fill layers and cells without their own content; masks / subtract / a cell's own
// shape keep the cell-by-cell drawing (they work inside one cell). Paper rect, transforms and inks are unchanged.
export function layerPasses(geo, items) {
  if (!geo || !geo.layers || geo.layers.length < 2 || items.some(it => it.content)) return null;
  if (items.some(it => (it.ov && it.ov.top !== 'order') || it.z)) return null;   // + a cell's own order   // Tile › On top: the cell on top covers the whole cell below (Diego, Oct 26, 2026)
  if (!geo.layers.every(l => (l.role || 'fill') === 'fill')) return null;
  return geo.layers.map(l => ({ ...geo, layers: [l] }));
}
// Clip to cell (Component, Oct 12, 2026): each cell's drawing cut to its own frame, in the Component's coordinates
export const cellClipShape = (it, halfX, halfY) => (it.poly
  ? `<polygon points="${it.poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}"/>`
  : `<rect x="${(halfX + it.cx + (it.ox || 0) - itemW(it) / 2).toFixed(2)}" y="${(halfY + it.cy + (it.oy || 0) - itemH(it) / 2).toFixed(2)}" width="${itemW(it).toFixed(2)}" height="${itemH(it).toFixed(2)}"/>`);
export function clipCellCanvas(ctx, it, halfX, halfY) {
  ctx.beginPath();
  if (it.poly) { it.poly.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
  else ctx.rect(halfX + it.cx + (it.ox || 0) - itemW(it) / 2, halfY + it.cy + (it.oy || 0) - itemH(it) / 2, itemW(it), itemH(it));   // a Tile Offset moves the cell
  ctx.clip();
}
export function drawItemsPlain(ctx, itemsToDraw, geo, path, boxW, boxH, multiply) {
  const halfX = boxW / 2, halfY = (boxH == null ? boxW : boxH) / 2;
  const overrideCache = new Map();   // seedType|params → {geo,path}, so several cells sharing one override don't re-tessellate
  const passes = layerPasses(geo, itemsToDraw), kinds = castKinds();
  if (!kinds) {
    if (passes) { passes.forEach(pg => drawItemsPlainOnce(ctx, itemsToDraw, pg, path, halfX, halfY, multiply, overrideCache, geo)); return; }
    drawItemsPlainOnce(ctx, itemsToDraw, geo, path, halfX, halfY, multiply, overrideCache, geo);
    return;
  }
  // Cast (Nov 22, 2026): the casts that fall on the Paper, every one before any cell; then each cell's casts that fall
  // on the shapes right before it (over the cells drawn earlier); then the shapes. Cell edge › Cut at the cell clips a
  // cast to its cell, Spill over never does (whatever Clip to cell says).
  const prev = live.castPass, onShapes = kinds.filter(k => k.fall === 'shapes');
  const pre = onShapes.length ? run => { onShapes.forEach(k => { live.castPass = k; run(k.edge === 'cell'); }); live.castPass = 'none'; } : null;
  try {
    kinds.filter(k => k.fall === 'paper').forEach(k => { live.castPass = k; drawItemsPlainOnce(ctx, itemsToDraw, geo, path, halfX, halfY, multiply, overrideCache, geo, k.edge === 'cell'); });
    live.castPass = 'none';
    (passes || [geo]).forEach(pg => drawItemsPlainOnce(ctx, itemsToDraw, pg, path, halfX, halfY, multiply, overrideCache, geo, undefined, pre));
  } finally { live.castPass = prev; }
}
// clip: undefined = Clip to cell as set, else on / off (a cast pass) · pre(run): draws before each cell, run(clip) the cell
function drawItemsPlainOnce(ctx, itemsToDraw, geo, path, halfX, halfY, multiply, overrideCache, whole, clip, pre) {
  for (const it of itemsToDraw) {
    if (it.empty) continue;
    let itGeo = geo, itPath = path;
    if (it.content) {
      const key = it.content.seedType + '|' + JSON.stringify(it.content.seedParams || null);
      let hit = overrideCache.get(key);
      if (!hit) { const g = resolveItemGeo(it, geo); hit = { geo: g, path: new Path2D(g.d) }; overrideCache.set(key, hit); }
      itGeo = hit.geo; itPath = hit.path;
    }
    const run = cut => {
    const drawOne = () => {
      ctx.save();
      if (multiply) ctx.globalCompositeOperation = 'multiply';   // Blend → Multiply: each cell's ink mixes with what is under it
      if (cut) clipCellCanvas(ctx, it, halfX, halfY);
      ctx.translate(halfX + it.cx + (it.dx || 0), halfY + it.cy + (it.dy || 0));
      ctx.rotate(it.rotation * Math.PI / 180);
      const fit = it.cellSize / 100;
      ctx.scale((it.flipH ? -1 : 1) * it.scale * fit * (it.kx || 1), (it.flipV ? -1 : 1) * it.scale * fit * (it.ky || 1));
      ctx.translate(-50, -50);
      applyElementStretchCanvas(ctx);   // reads getElementAppearance() itself — must run inside the withAppearance below too
      ctx.translate(itGeo.normTx * itGeo.normScale, itGeo.normTy * itGeo.normScale);
      ctx.scale(itGeo.normScale, itGeo.normScale);
      paintGeoCanvas(ctx, itGeo, itPath, it.color);
      ctx.restore();
    };
    // A cell with its own content carries its own Appearance snapshot too
    // (Component Edit mode) — withAppearance makes every getElementAppearance()
    // read inside drawOne() (including applyElementStretchCanvas's own) see
    // that snapshot instead of the live/global panel, for this item only.
    const drawIt = () => withItemParts(it, it.content ? itGeo : whole, drawOne);   // the parts' inks count the whole stack (a pass paints one layer)
    if (it.content && it.content.appearance) withAppearance(it.content.appearance, drawIt);
    else drawIt();
    };
    if (pre) pre(run);
    run(clip === undefined ? state.componentClip : clip);
  }
}
// SVG: `content` clipped to the union of `polys` (each a point list, in the content's own coords); as-is when polys is null.
export function clipToCellShapes(polys, content) {
  if (!polys) return content;
  const id = 'cellsclip-' + nextDrawId();
  return `<clipPath id="${id}">${polys.map(p => `<polygon points="${p.map(q => q.map(v => v.toFixed(2)).join(',')).join(' ')}"/>`).join('')}</clipPath><g clip-path="url(#${id})">${content}</g>`;
}
export function drawComponentCanvas(ctx, items, seed, size) {
  const dims = resolvedComponentDims(size);
  ctx.clearRect(0, 0, dims.w, dims.h);
  const geo = SEED_TYPES[seed.type].geometry(seed);
  const path = new Path2D(geo.d);
  const under = (state.componentRole === 'container' || state.componentRole === 'mask') ? resolveUnderlyingComponent(state.underlyingComponentName) : null;

  if (!under) {
    const shape = latticeShapePath(items);
    if (shape) { ctx.save(); ctx.clip(shape); }
    hooks.fillPaper(ctx, state.paperColor, 0, 0, dims.w, dims.h);
    paintPaperPatternCanvas(ctx, dims.w, dims.h);
    const drawn = drawOrder(items);
    if (drawn.length > items.length) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, dims.w, dims.h); ctx.clip(); }   // a Seamless repeat: one period
    const prevWash = live.washSheet;
    live.washSheet = { w: dims.w, h: dims.h, m: ctx.getTransform() };   // Wash over All the shapes: the Component frame
    try { drawItemsPlain(ctx, drawn, geo, path, dims.w, dims.h, state.componentBlend === 'multiply'); } finally { live.washSheet = prevWash; }
    if (drawn.length > items.length) ctx.restore();
    if (shape) ctx.restore();
    return;
  }

  size = dims.w;   // role active — resolvedComponentDims already forced dims.w === dims.h
  // ONE combined Path2D unioning every cell's own transformed outline —
  // Canvas2D has no <clipPath>-style bug (it never parses markup), so this
  // is the direct, simple equivalent of the SVG boundary-flatten above.
  const half = size / 2;
  const boundaryPath = new Path2D();
  const boundaryApp = getElementAppearance();
  for (const it of items) {
    if (it.empty) continue;
    const fit = it.cellSize / 100;
    const sx = (it.flipH ? -1 : 1) * it.scale * fit * (it.kx || 1), sy = (it.flipV ? -1 : 1) * it.scale * fit * (it.ky || 1);
    const m = new DOMMatrix()
      .translate(half + it.cx + (it.dx || 0), half + it.cy + (it.dy || 0)).rotate(it.rotation).scale(sx, sy).translate(-50, -50)
      .multiply(appearanceMatrix(boundaryApp))
      .translate(geo.normTx * geo.normScale, geo.normTy * geo.normScale).scale(geo.normScale, geo.normScale);
    boundaryPath.addPath(path, m);
  }

  const underGeo = SEED_TYPES[under.seed.type].geometry(under.seed);
  const underPath = new Path2D(underGeo.d);
  const fitScale = size / under.size;

  if (state.componentRole === 'container') {
    ctx.save();
    ctx.clip(boundaryPath);
    hooks.fillPaper(ctx, under.paperColor, 0, 0, size, size);
    withAppearance(under.appearance, () => paintPaperPatternCanvas(ctx, size, size));
    ctx.save();
    ctx.scale(fitScale, fitScale);
    withEntryInks(under.colors, () => withAppearance(under.appearance, () => drawItemsPlain(ctx, under.items, underGeo, underPath, under.size)));
    ctx.restore();
    ctx.restore();
  } else {
    // Mask: paint this Component's own paper + the underlying Component
    // normally, then erase the boundary's own silhouette to REAL alpha
    // transparency (destination-out) — the same unifying mechanism
    // confirmed for Creator: "empty" wherever nothing else is beneath,
    // a genuine hole wherever there is.
    hooks.fillPaper(ctx, state.paperColor, 0, 0, size, size);
    paintPaperPatternCanvas(ctx, size, size);
    ctx.save();
    ctx.scale(fitScale, fitScale);
    hooks.fillPaper(ctx, under.paperColor, 0, 0, under.size, under.size);
    withEntryInks(under.colors, () => withAppearance(under.appearance, () => paintPaperPatternCanvas(ctx, under.size, under.size)));
    withEntryInks(under.colors, () => withAppearance(under.appearance, () => drawItemsPlain(ctx, under.items, underGeo, underPath, under.size)));
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.fill(boundaryPath);
    ctx.restore();
  }
}
// Just the body markup (paper rect + clip/mask + items), no outer <svg> or
// <metadata> — the piece both buildComponentSVG() (Screen mode + Figma)
// and buildPrintComponentSVG() (Print mode) wrap.
export function buildComponentSVGBody(items, seed, size) {
  const dims = resolvedComponentDims(size);
  const halfX = dims.w / 2, halfY = dims.h / 2;
  const geo = SEED_TYPES[seed.type].geometry(seed);
  const under = (state.componentRole === 'container' || state.componentRole === 'mask') ? resolveUnderlyingComponent(state.underlyingComponentName) : null;
  // Container keeps the usual unconditional paper rect (the boundary only
  // ever occupies its own small item area — everywhere else stays plain
  // paper, same as any other item). Mask does NOT paint one here: a real
  // alpha-transparent knockout has to erase THROUGH the paper too, so for
  // mask the paper rect moves inside the masked group below instead —
  // otherwise the "hole" would only remove the underlying layer and still
  // show opaque paper underneath, not a genuine hole.
  let body = (under && state.componentRole === 'mask') ? '' : `<rect width="${dims.w}" height="${dims.h}" fill="${state.paperColor}"/>` + paperPatternSVG(dims.w, dims.h);
  const latticeClip = !under && items.length && items[0].poly ? 'cellsclip-' + nextDrawId() : null;

  if (under) {
    // Role active — resolvedComponentDims already forced dims.w === dims.h,
    // so the rest of this branch keeps the existing square-frame maths
    // (`size`/`half`) exactly as before.
    const size2 = dims.w, half = size2 / 2;
    const underGeo = SEED_TYPES[under.seed.type].geometry(under.seed);
    const fitScale = size2 / under.size;
    let underBody = `<rect width="${under.size}" height="${under.size}" fill="${under.paperColor}"/>` + withEntryInks(under.colors, () => withAppearance(under.appearance, () => paperPatternSVG(under.size, under.size)));
    for (const it of under.items) {
      if (it.empty) continue;
      const fit = it.cellSize / 100;
      const sx = (it.flipH ? -1 : 1) * it.scale * fit * (it.kx || 1), sy = (it.flipV ? -1 : 1) * it.scale * fit * (it.ky || 1);
      underBody += `<g transform="translate(${(under.size / 2 + it.cx + (it.dx || 0)).toFixed(2)},${(under.size / 2 + it.cy + (it.dy || 0)).toFixed(2)}) rotate(${it.rotation}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(-50,-50)">`
        + withEntryInks(under.colors, () => withAppearance(under.appearance, () => elementPathMarkup(resolveItemGeo(it, underGeo), it.color))) + `</g>`;
    }
    // fitScale maps the underlying Component's own frame exactly onto this
    // one's (size2 = under.size * fitScale by construction) — a plain
    // scale from the origin already covers corner-to-corner, no centring
    // offset needed since both frames are square.
    const underWrapped = `<g transform="scale(${fitScale.toFixed(4)})">${underBody}</g>`;
    const uid = 'compfx-' + String(state.underlyingComponentName).replace(/[^a-zA-Z0-9_-]/g, '_') + '-' + nextDrawId();   // unique per drawing (see nextDrawId)
    if (state.componentRole === 'container') {
      body += `<clipPath id="${uid}">${componentBoundaryClipContent(items, geo, half)}</clipPath>`
        + `<g clip-path="url(#${uid})">${underWrapped}</g>`;
    } else {
      body += `<mask id="${uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${size2}" height="${size2}">`
        + `<rect width="${size2}" height="${size2}" fill="white"/>${componentBoundaryMaskContent(items, geo, half)}</mask>`
        + `<g mask="url(#${uid})"><rect width="${size2}" height="${size2}" fill="${state.paperColor}"/>${paperPatternSVG(size2, size2)}${underWrapped}</g>`;
    }
  } else {
    const drawn = drawOrder(items);   // Overlap: who is on top, and a Seamless repeat's copies (Oct 26, 2026)
    const passes = layerPasses(geo, drawn), weave = drawn.length && drawn[0].ov && drawn[0].ov.top === 'weave', cells = [];
    let inks = '';
    // Cast (Nov 22, 2026) — as drawItemsPlain: the Paper's casts first, each cell's casts on the shapes right before it
    const kinds = castKinds(), prevCast = live.castPass;
    const onShapes = kinds ? kinds.filter(k => k.fall === 'shapes') : [];
    const cellOf = (it, itGeo, whole, cut) => {
      const fit = it.cellSize / 100;
      const sx = (it.flipH ? -1 : 1) * it.scale * fit * (it.kx || 1), sy = (it.flipV ? -1 : 1) * it.scale * fit * (it.ky || 1);
      const paint = () => withItemParts(it, whole, () => elementPathMarkup(itGeo, it.color));
      const markup = (it.content && it.content.appearance) ? withAppearance(it.content.appearance, paint) : paint();
      if (!markup) return '';
      const g = `<g transform="translate(${(halfX + it.cx + (it.dx || 0)).toFixed(2)},${(halfY + it.cy + (it.dy || 0)).toFixed(2)}) rotate(${it.rotation}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(-50,-50)"${state.componentBlend === 'multiply' ? ' style="mix-blend-mode:multiply"' : ''}>${markup}</g>`;
      if (!cut) return g;
      const cid = 'cellcut-' + nextDrawId();
      return `<clipPath id="${cid}">${cellClipShape(it, halfX, halfY)}</clipPath><g clip-path="url(#${cid})">${g}</g>`;
    };
    const castsOf = (it, ks) => ks.map(k => { live.castPass = k; return cellOf(it, resolveItemGeo(it, geo), resolveItemGeo(it, geo), k.edge === 'cell'); }).join('');
    try {
    if (kinds) {
      for (const it of drawn) if (!it.empty) inks += castsOf(it, kinds.filter(k => k.fall === 'paper'));
      live.castPass = 'none';
    }
    for (const pass of (passes || [null])) for (const it of drawn) {
      if (it.empty) continue;
      const fit = it.cellSize / 100;
      const sx = (it.flipH ? -1 : 1) * it.scale * fit * (it.kx || 1);
      const sy = (it.flipV ? -1 : 1) * it.scale * fit * (it.ky || 1);
      // A cell with its own content carries its own Appearance snapshot too
      // (Component Edit mode) — withAppearance makes elementPathMarkup's own
      // getElementAppearance() read see that snapshot instead of the live/
      // global panel, for this one item only; every other item keeps
      // reading whatever appearance is already in effect for this whole
      // call (the live panel normally, or componentEditDefaultAppearance
      // while renderComponentEditCanvas has it wrapped).
      // a pass paints ONE layer, but the parts' inks (Each part the next ink) count every part: they read the whole stack
      const whole = resolveItemGeo(it, geo), itGeo = pass || whole, paint = () => withItemParts(it, whole, () => elementPathMarkup(itGeo, it.color));
      // Wash over All the shapes: the cell's place in the Component frame (the <g> below, as a matrix)
      const prevWash = live.washSheet;
      live.washSheet = { w: dims.w, h: dims.h, cell: new DOMMatrix().translate(halfX + it.cx + (it.dx || 0), halfY + it.cy + (it.dy || 0)).rotate(it.rotation).scale(sx, sy).translate(-50, -50) };
      let markup;
      try { markup = (it.content && it.content.appearance) ? withAppearance(it.content.appearance, paint) : paint(); } finally { live.washSheet = prevWash; }
      const cell = `<g transform="translate(${(halfX + it.cx + (it.dx || 0)).toFixed(2)},${(halfY + it.cy + (it.dy || 0)).toFixed(2)}) rotate(${it.rotation}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(-50,-50)"${state.componentBlend === 'multiply' ? ' style="mix-blend-mode:multiply"' : ''}>`
        + markup + `</g>`;
      const one = state.componentClip ? (() => { const cid = 'cellcut-' + nextDrawId(); return `<clipPath id="${cid}">${cellClipShape(it, halfX, halfY)}</clipPath><g clip-path="url(#${cid})">${cell}</g>`; })() : cell;
      if (onShapes.length) { const pg = pass; inks += onShapes.map(k => { live.castPass = k; const w = resolveItemGeo(it, geo); return cellOf(it, pg || w, w, k.edge === 'cell'); }).join(''); live.castPass = 'none'; }
      if (weave) cells.push(one); else inks += one;
    }
    } finally { live.castPass = prevCast; }
    // Weave (Oct 26, 2026): each cell masked by the silhouettes of the neighbours over it — the drawing order no longer
    // decides, so the over / under can go round (A over B over C over A), which painting in order cannot do
    if (weave) {
      // a neighbour's silhouette: its drawing, ids dropped (they stay the original's), turned black by its alpha (a filter —
      // a pattern, a photo or any colour covers by its shape), grown by the Crossing gap
      const covers = weaveCovers(drawn), sil = k => cells[k].replace(/\sid="[^"]*"/g, '');
      cells.forEach((one, k) => {
        if (!covers[k].length) { inks += one; return; }
        const mid = 'weave-' + nextDrawId(), ov = drawn[k].ov, r = (ov.margin || 0) * drawn[k].cellSize;
        // Margin: the Paper left round the cell on top (the neighbours' silhouettes grown by it, in the Component's units)
        const grow = `<filter id="${mid}f" filterUnits="userSpaceOnUse" x="0" y="0" width="${dims.w}" height="${dims.h}"><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/>${r > 0 ? `<feMorphology operator="dilate" radius="${r.toFixed(2)}"/>` : ''}</filter>`;
        inks += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${dims.w}" height="${dims.h}"><rect width="${dims.w}" height="${dims.h}" fill="#ffffff"/>${grow}<g filter="url(#${mid}f)">${covers[k].map(sil).join('')}</g></mask><g mask="url(#${mid})">${one}</g>`;
      });
    }
    // a Seamless repeat's copies reach past the frame: cut there, so a nested copy (Symbol, tile view) stays one period
    // cells that reach into each other (Tile, a cell's Move / order, a Gap below 0): the plates knock out what is covered
    // (plateSVG reads the mark); a drawing where nothing covers keeps the plain plate
    const reachOut = drawn.some(it => it.ov) || (items.length > 1 && !items[0].poly && items.some((it, k) => k && Math.abs(it.cx - items[0].cx) < itemW(it) * 0.999 && Math.abs(it.cy - items[0].cy) < itemH(it) * 0.999));
    if (reachOut) inks = `<g data-fvs-overlap="">${inks}</g>`;
    if (drawn.length > items.length) { const fid = 'wrapcut-' + nextDrawId(); body += `<clipPath id="${fid}"><rect width="${dims.w}" height="${dims.h}"/></clipPath><g clip-path="url(#${fid})">${inks}</g>`; }
    else body += inks;
  }
  // A cell-shape lattice: the canvas is the cells' own outline — Paper and cells clipped to it.
  if (latticeClip) body = `<clipPath id="${latticeClip}">${items.map(it => `<polygon points="${it.poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}"/>`).join('')}</clipPath><g clip-path="url(#${latticeClip})">${body}</g>`;
  return body;
}
export function buildComponentSVG(items, seed, size) {
  const dims = resolvedComponentDims(size);
  const meta = { tool: 'FVS', ruleSource: state.selectedRuleSource || '', cells: items.length, exportedAt: new Date().toISOString() };
  const body = buildComponentSVGBody(items, seed, size);
  const cellCls = items.length && items[0].poly && !componentRoleActive() ? ' class="is-cell"' : '';   // a cell-shape lattice: the canvas is its outline
  return `<svg xmlns="http://www.w3.org/2000/svg"${cellCls} width="${dims.w}" height="${dims.h}" viewBox="0 0 ${dims.w} ${dims.h}">`
    + `<metadata>${JSON.stringify(meta)}</metadata>` + body + `</svg>`;
}
// ── Seed preview strip — the current Seed on its own, at 0/90/
// 180/270° and each flip, so an asymmetric or uploaded shape's behaviour
// under a transform is visible before committing to a full grid
// generation. Shares the same geometry/transform discipline as
// buildComponentSVG, for exactly one item instead of a 4-cell grid. ──
export function buildSeedPreviewSVG(seed, rotation, flipH, flipV, size, opts = {}) {
  const geo = SEED_TYPES[seed.type].geometry(seed);
  const half = size / 2;
  // A non-square cell shape IS the canvas: Paper only inside its outline, transparent outside, framed by
  // its circumradius so every turn stays in view.
  const cs = cellShapeOf(seed), k = cs === 'triangle' ? 50 / CELL_SHAPES.triangle.R : 1;
  const sx = (flipH ? -1 : 1) * (size / 100) * k, sy = (flipV ? -1 : 1) * (size / 100) * k;
  const T = `translate(${half},${half}) rotate(${rotation}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(-50,-50)`;
  const body = `<g transform="${T}">` + elementPathMarkup(geo, colorAt(0)) + `</g>`;
  const poly = cellPolyOf(seed);   // a Rectangle Element's box is its canvas too (Oct 23, 2026)
  if (!poly) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
      + `<rect width="${size}" height="${size}" fill="${state.paperColor}"/>${paperPatternSVG(size, size)}${body}</svg>`;
  }
  const pts = poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ');
  // opts.crop: a Rectangle Element drawn as its box alone (the Components area's thumbnail — Diego, Oct 23, 2026: a wide
  // wordmark was a thin strip in a big white square); the canvas and the views keep the square with the box in it
  if (opts.crop && cellShapeOf(seed) === 'square') {
    const b = elementBox(cellAspectOf(seed)), k = size / 100, f = v => (v * k).toFixed(2);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(b.w)}" height="${f(b.h)}" viewBox="${f(b.x)} ${f(b.y)} ${f(b.w)} ${f(b.h)}">`
      + `<rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" fill="${state.paperColor}"/>${body}</svg>`;
  }
  const id = 'cellclip-' + nextDrawId();
  const edge = opts.outline ? `<polygon class="cell-edge" transform="${T}" points="${pts}" fill="none" stroke="var(--border-strong)" stroke-width="1" vector-effect="non-scaling-stroke"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="is-cell" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
    + `<clipPath id="${id}"><polygon transform="${T}" points="${pts}"/></clipPath>`
    + `<g clip-path="url(#${id})"><rect width="${size}" height="${size}" fill="${state.paperColor}"/>${paperPatternSVG(size, size)}${body}</g>${edge}</svg>`;
}
// Show as tile (Oct 13, 2026) — the Element on the canvas with its neighbours, so you see where it meets the next
// cell: the box −50…150 (the Element at half size, half of each neighbour — where the joins are), one tile per cell of
// the Paper tile's own lattice (tileAt: Grid / Brick / Half-drop, Turn), at spacing 100 = one cell edge to edge. The
// centre is drawn as on the plain canvas (its parts tagged in Edit parts); the neighbours are <use> copies of an
// untagged drawing, faded by CSS (.fvs-tile-ghost). Screen only — never an export. Square cells only.
export const TILE_VIEW = { x: -50, w: 200 };
// A Rectangle Element's canvas as its box alone (Oct 26, 2026 — Diego: on the board the sheet takes the box): only the
// root's size and viewBox change, so every overlay drawn in the canvas's own units (parts, the cut grid, the snap
// guide) stays where it was. The sheet's own proportions: the short side as the square's, the long side longer.
export function cropSvgToBox(svg, a, size) {
  if (!a || a === 1) return svg;
  const b = elementBox(a), k = size / 100, f = v => (v * k).toFixed(2);
  // the box is the sheet now: a work sheet like the square's — the sheet line and the pile (fvs.css), not a cell's edge
  return svg.replace(/<svg\b([^>]*?)\swidth="[^"]*"\sheight="[^"]*"\sviewBox="[^"]*"/, (m, pre) => `<svg${pre} width="${f(b.w)}" height="${f(b.h)}" viewBox="${f(b.x)} ${f(b.y)} ${f(b.w)} ${f(b.h)}"`)
    .replace(/^(<svg\b[^>]*?)\sclass="is-cell"/, '$1').replace(/<polygon class="cell-edge"[^>]*\/>/, '');
}
export const sheetScaleOf = a => ({ kw: Math.max(1, a || 1), kh: Math.max(1, 1 / (a || 1)) });
export function buildSeedTileSVG(seed, view, tile, size) {
  const geo = SEED_TYPES[seed.type].geometry(seed), v = view || {}, t = tile || {};
  const orient = turn => `rotate(${(v.r || 0) + turn}) scale(${v.fh ? -1 : 1},${v.fv ? -1 : 1})`;
  const id = 'tile-' + nextDrawId(), tag = live.tagParts;
  live.tagParts = false;
  let def;
  try { def = elementPathMarkup(geo, colorAt(0)); } finally { live.tagParts = tag; }
  const lo = TILE_VIEW.x, hi = TILE_VIEW.x + TILE_VIEW.w, cs = cellShapeOf(seed);
  let ghosts = '';
  if (cs !== 'square') {
    // a Circle / Triangle / Hexagon cell tiles in its own lattice, as the Component lays it out (cellLatticeCells at
    // one cell = the 0..100 box): each neighbour turned to its cell's pose (baseRot), the centre one an upright cell
    // moved onto the Element's own (its centroid is 50,50 for every cell shape). Layout / Turn are the square's.
    const rot = c => c.baseRot || 0;
    const cells = cellLatticeCells(cs, 3, 100, 'hexagon');
    const up = cells.filter(c => Math.abs(rot(c)) < 1e-6).sort((a, b) => Math.hypot(...a.centroid) - Math.hypot(...b.centroid))[0];
    const ox = 50 - up.centroid[0], oy = 50 - up.centroid[1];
    for (const c of cells) {
      if (c === up) continue;
      const cx = c.centroid[0] + ox, cy = c.centroid[1] + oy;
      if (cx + 60 <= lo || cx - 60 >= hi || cy + 60 <= lo || cy - 60 >= hi) continue;
      ghosts += `<use href="#${id}" transform="translate(${cx.toFixed(3)},${cy.toFixed(3)}) ${orient(rot(c))} translate(-50,-50)"/>`;
    }
  } else for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    if (!i && !j) continue;
    const bx = elementBox(cellAspectOf(seed));   // a Rectangle Element tiles W × H (Oct 23, 2026); square: 100 × 100
    const p = tileAt(i, j, 100, t.layout, t.turn), cx = 50 + p.gx * bx.w / 100, cy = 50 + p.gy * bx.h / 100;
    if (cx + 50 <= lo || cx - 50 >= hi || cy + 50 <= lo || cy - 50 >= hi) continue;
    ghosts += `<use href="#${id}" transform="translate(${cx},${cy}) ${orient(p.turn)} translate(-50,-50)"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="fvs-tile-view" width="${size}" height="${size}" viewBox="${lo} ${lo} ${TILE_VIEW.w} ${TILE_VIEW.w}">`
    + `<defs><g id="${id}">${def}</g></defs>`
    + `<rect x="${lo}" y="${lo}" width="${TILE_VIEW.w}" height="${TILE_VIEW.w}" fill="${state.paperColor}"/>`
    + `<g class="fvs-tile-ghost">${ghosts}</g>`
    + `<g transform="translate(50,50) ${orient(0)} translate(-50,-50)">${elementPathMarkup(geo, colorAt(0))}</g>`
    + `</svg>`;
}
// Where the ink meets the box edge — the joins: per side, the spans (along that side, 0..100) where the ink reaches
// the edge, merged. A side counts when the ink comes within `tol` of it; the span is the ink at its closest (within
// 0.05 of that, or everything past the edge when it crosses it) — so a tangent curve marks its one point, not the
// stretch that runs near the edge. `pts` = measureElementInk's samples ({x, y, px, py}: a point and its stroke's
// half extent), already in the view's orientation. Pure, for the tile overlay, Snap and the tests.
export function edgeContacts(pts, tol = 0.5) {
  const sides = {
    top: q => [q.y - q.py, q.x - q.px, q.x + q.px], right: q => [100 - (q.x + q.px), q.y - q.py, q.y + q.py],
    bottom: q => [100 - (q.y + q.py), q.x - q.px, q.x + q.px], left: q => [q.x - q.px, q.y - q.py, q.y + q.py],
  };
  const out = {};
  for (const k in sides) {
    const rows = pts.map(sides[k]), dmin = rows.reduce((m, r) => Math.min(m, r[0]), Infinity);
    if (!(dmin <= tol)) { out[k] = []; continue; }
    const lim = Math.max(dmin, 0) + 0.05;
    const a = rows.filter(r => r[0] <= lim).map(([, u, w]) => [Math.max(0, u), Math.min(100, w)]).filter(([u, w]) => w >= u).sort((m, n) => m[0] - n[0]), merged = [];
    for (const r of a) { const last = merged[merged.length - 1]; if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]); else merged.push([r[0], r[1]]); }
    out[k] = merged.map(([u, w]) => ({ from: +u.toFixed(2), to: +w.toFixed(2), mid: +((u + w) / 2).toFixed(2) }));
  }
  return out;
}
// A point of the plain (0°) Element in a view's orientation: turned / flipped about the box centre, its stroke's
// half extent swapped on a quarter turn.
export function orientInkPoint(q, view) {
  const v = view || {}, a = (v.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const dx = (q.x - 50) * (v.fh ? -1 : 1), dy = (q.y - 50) * (v.fv ? -1 : 1);
  const quarter = Math.abs(Math.round(Math.sin(a))) === 1;
  return { x: 50 + dx * c - dy * s, y: 50 + dx * s + dy * c, px: quarter ? q.py : q.px, py: quarter ? q.px : q.py };
}
// The same joins on a polygon cell (Circle / Triangle / Hexagon, the cell's outline in the 0..100 box): for every edge,
// the stretch of it the ink reaches (within `tol`, at its closest — as edgeContacts), as a segment [x1, y1, x2, y2].
// A point counts for an edge when it lies beyond (or within tol of) that edge's line, inside the edge's own span.
export function polyEdgeContacts(pts, poly, tol = 0.5) {
  const out = [], n = poly.length;
  const cx = poly.reduce((a, p) => a + p[0], 0) / n, cy = poly.reduce((a, p) => a + p[1], 0) / n;
  for (let k = 0; k < n; k++) {
    const [ax, ay] = poly[k], [bx, by] = poly[(k + 1) % n], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    let nx = -uy, ny = ux;
    if ((ax - cx) * nx + (ay - cy) * ny < 0) { nx = -nx; ny = -ny; }   // the outward normal
    const rows = pts.map(q => {
      const reach = Math.abs(nx) * q.px + Math.abs(ny) * q.py, t = (q.x - ax) * ux + (q.y - ay) * uy;
      return [-((q.x - ax) * nx + (q.y - ay) * ny + reach), t];
    }).filter(([, t]) => t >= -tol && t <= L + tol);
    if (!rows.length) continue;
    const dmin = rows.reduce((m, r) => Math.min(m, r[0]), Infinity);
    if (!(dmin <= tol)) continue;
    const ts = rows.filter(r => r[0] <= Math.max(dmin, 0) + 0.05).map(r => Math.min(L, Math.max(0, r[1]))).sort((a, b) => a - b);
    let s0 = ts[0], s1 = ts[0];
    const push = () => { const m = (s0 + s1) / 2, h = Math.max((s1 - s0) / 2, 0.75); out.push([ax + ux * (m - h), ay + uy * (m - h), ax + ux * (m + h), ay + uy * (m + h)]); };
    for (const t of ts.slice(1)) { if (t <= s1 + 1) s1 = t; else { push(); s0 = s1 = t; } }
    push();
  }
  return out;
}
export function polyEdgeOverlaySVG(poly, segs) {
  const n = poly.length, pts = poly.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ');
  const dots = n > 12 ? '' : poly.flatMap((p, k) => { const q = poly[(k + 1) % n]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]; })
    .map(([x, y]) => `<circle class="fvs-tile-dot" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.2"/>`).join('');
  const ticks = segs.map(([x1, y1, x2, y2]) => `<line class="fvs-tile-tick" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"/>`).join('');
  return `<g class="fvs-tile-overlay" pointer-events="none"><polygon class="fvs-guide" points="${pts}"/>${dots}${ticks}</g>`;
}
// The overlay over the centre cell: its box (dashed, the guides' look), the edge midpoints + corners (faint dots) and
// a solid tick along every span where the ink meets an edge.
export function tileEdgeOverlaySVG(contacts) {
  const dots = [[50, 0], [100, 50], [50, 100], [0, 50], [0, 0], [100, 0], [100, 100], [0, 100]]
    .map(([x, y]) => `<circle class="fvs-tile-dot" cx="${x}" cy="${y}" r="1.2"/>`).join('');
  const seg = (k, u, w) => k === 'top' ? [u, 0, w, 0] : k === 'bottom' ? [u, 100, w, 100] : k === 'left' ? [0, u, 0, w] : [100, u, 100, w];
  const ticks = Object.keys(contacts || {}).flatMap(k => contacts[k].map(c => {
    const [a, b] = c.to - c.from < 1.5 ? [c.mid - 0.75, c.mid + 0.75] : [c.from, c.to];
    const [x1, y1, x2, y2] = seg(k, a, b);
    return `<line class="fvs-tile-tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  })).join('');
  return `<g class="fvs-tile-overlay" pointer-events="none"><rect class="fvs-guide" x="0" y="0" width="100" height="100"/>${dots}${ticks}</g>`;
}
// A saved Element drawn from its entry alone — its own inks, Paper and appearance, its orientation. For a copy that
// carries no cached thumbnail (a Figure graph's content node keeps the entry without it): drawing it from the outline
// alone painted every saved Element in --ink, black and white (Diego, Oct 9, 2026).
export function savedElementEntrySVG(e) {
  if (!e || !e.seed || !SEED_TYPES[e.seed.type]) return '';
  const o = e.orientation || {}, prev = { paper: state.paperColor, colors: state.colors };
  state.paperColor = e.paperColor || '#ffffff';
  if (e.colors && e.colors.length) state.colors = e.colors.slice();   // colorAt(0) reads state.colors, layer inks the override
  try { return withEntryInks(e.colors, () => withAppearance(e.appearance, () => buildSeedPreviewSVG(e.seed, o.rotation || 0, !!o.flipH, !!o.flipV, 100)), e.inkShades); }
  finally { state.paperColor = prev.paper; state.colors = prev.colors; }
}
