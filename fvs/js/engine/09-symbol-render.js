// Flexible Visual System · engine/09-symbol-render — the engine part of 09-symbol-render.js: model + logic, no DOM UI.
// Uses no panel control, page element or timer — only the model (state, the saved-item stores), pure Organica maths
// and the offscreen measuring helpers. Chosen mechanically at the split (Oct 2026); check.py "fvs engine" keeps it so. Map: docs/FVS.md §11.
import {
  cellInk, cellInks, cellOwnInks, entryItemInk, live, offscreenCanvas, slotInks, state, symbolSlotOn
} from './00-core.js';
import {
  CELL_SHAPES, SEED_TYPES, cellAspectOf, cellShapeOf, elementBox, frameDims, frameSize, polygonCellTurn, resolveCellPlacement,
  resolveGridCells
} from './01-geometry.js';
import {
  SYMBOL_SEED_DEFAULTS
} from './02-seed-ui.js';
import {
  mod360
} from './03-rules.js';
import {
  DEFAULT_APPEARANCE, buildComponentItems, drawOrder, weaveCovers, paintPaperPatternCanvas, paperPatternSVG, resolveItemGeo,
  getElementAppearance, paintPhotoCanvas, patternOf, photoImageTag, photoPlan, withAppearance
} from './04-appearance.js';
import {
  applyElementStretchCanvas, clipToCellShapes, elementPathMarkup, latticeShapePath, nextDrawId, patternAttrs, patternGeometry,
  paintGeoCanvas, withEntryInks, cellClipShape, clipCellCanvas, layerPasses, registerEntryShades, shadesFollow, castKindsAll
} from './05-render-component.js';
import {
  LIBRARY, fillPaper, isPaperNone
} from './07-library.js';
import {
  alignedPlacements, cellClips, cellLook, getSymbolGrid, overlapGrowth, symbolFrame, symbolLook, withPlacementDefaults
} from './08-symbol-grid.js';
import { provide } from '../hooks.js';
// By slot (Dec 1, 2026): is this saved-Element cell drawn with the Symbol's inks; and the shading its slotted inks carry —
// its own shading moved onto the new colours (shadesFollow), and a Symbol ink shaded in the Symbol's Palette keeps that.
// its own Paper (and look) only where the colour rule gives a saved Element its own palette and the Symbol's Palette is not
// by slot (then the Paper is the Symbol's) — colours set in the Symbol (cell.colorsSet, Dec 2, 2026) recolour it, they never
// bring its Paper back (a white box round the edited cell — Diego, Dec 2)
const ownByRule = cell => (state.colorRule.mode === 'own' || state.colorRule.mode === 'element') && !!(cell.ownColors && cell.ownColors.length);
const cellSlot = cell => symbolSlotOn() && !cell.colorsSet && !!(cell.ownColors && cell.ownColors.length);
const _slotShadeMemo = new WeakMap();
export function slotShades(fromColors, fromShades, toColors) {
  if (!toColors) return null;
  const key = (fromColors || []).join(',') + '|' + JSON.stringify(fromShades || null) + '|' + JSON.stringify(state.inkShades || null), hit = _slotShadeMemo.get(toColors);
  if (hit && hit.key === key) return hit.map;
  const followed = fromColors && fromShades ? shadesFollow(fromColors, fromShades, toColors) : null, map = { ...(followed || {}) };
  toColors.forEach(hex => { const k = String(hex).toLowerCase(), d = state.inkShades && state.inkShades[k]; if (d) map[k] = d; });
  const out = Object.keys(map).length ? map : null;
  _slotShadeMemo.set(toColors, { key, map: out });
  return out;
}
// Names earlier files reach at run time (hooks.*) — live getters.
provide({
  buildSymbolSVG: () => buildSymbolSVG, cellPolygon: () => cellPolygon, placeInBox: () => placeInBox
});
export const _gcd = (a, b) => b ? _gcd(b, a % b) : a;
// The block a Component asks for, in Symbol cells, at this turn (90°/270° swap it).
// mode (a cell's Cells, Oct 27, 2026): 'fit' (default) = the proportion reduced; 'all' = every cell the Component is made of
// (2×4 → 2×4); 'one' = its own cell.
export function componentSpanOf(name, rotation, mode) {
  if (mode === 'one') return [1, 1];
  const entry = name && LIBRARY.peek()[name];
  const g = entry && entry.grid;
  if (!g || g.kind === 'loom' || !g.cols) return [1, 1];
  const c = g.cols, r = g.rows || g.cols, k = mode === 'all' ? 1 : _gcd(c, r);
  const q = (((rotation || 0) % 360) + 360) % 360;
  return (q === 90 || q === 270) ? [r / k, c / k] : [c / k, r / k];
}
// The cells of a block anchored at cell i, or null when it does not fit.
export function spanBlock(lat, i, span, taken, cells) {
  const c0 = lat.col[i], r0 = lat.row[i], out = [];
  for (let r = r0; r < r0 + span[1]; r++) for (let c = c0; c < c0 + span[0]; c++) {
    const k = lat.at(c, r);
    if (k < 0 || (taken && taken[k] != null && taken[k] !== i) || (k !== i && cells && cells[k] && cells[k].locked)) return null;
    out.push(k);
  }
  return out;
}
// Cells › Its grid size: the block as far as it goes — along the first row to the grid's edge or the first cell already
// covered / locked, then down while that whole row is free. The Component keeps its full size and is cut at the block's
// edge (Diego, Oct 27, 2026: "ricopre lo spazio attorno … l'inizio è sempre top left"). Always at least the cell itself.
export function spanBlockCropped(lat, i, span, taken, cells) {
  const c0 = lat.col[i], r0 = lat.row[i];
  const free = k => k >= 0 && !(taken && taken[k] != null && taken[k] !== i) && !(k !== i && cells && cells[k] && cells[k].locked);
  let w = 1, h = 1;
  while (w < span[0] && free(lat.at(c0 + w, r0))) w++;
  while (h < span[1]) { let ok = true; for (let c = c0; c < c0 + w; c++) if (!free(lat.at(c, r0 + h))) { ok = false; break; } if (!ok) break; h++; }
  const block = [];
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) block.push(lat.at(c, r));
  return { block, w, h };
}
// A Component cell's Cells (Oct 27, 2026), on its `span` key: true = In proportion (every placement's default since Oct 4),
// 'grid' = Its grid size, false / absent = One cell.
export const cellSpanMode = cell => (cell.span === 'grid' ? 'all' : cell.span ? 'fit' : 'one');
// A spanning Component whose block cells differ in size (a border dragged by hand): each of its modules
// goes in its own cell instead of the whole Component being spread evenly over the block. The frame is
// cut in as many bands as the block has cells along each axis; a band takes its cell's share of the
// block, and the modules in it move / stretch with it (kx, ky = the module's extra scale, read by the SVG
// and canvas drawers). Follows the cell's turn and flips (which frame axis lies along which block axis,
// and in which direction). Equal cells → the items come back untouched (same drawing as before).
export function modulesToBlockCells(items, W, H, reg, cell) {
  const rot = ((cell.rotation || 0) % 360 + 360) % 360, swap = rot === 90 || rot === 270;
  // world direction of the frame's x / y axes after flip + turn: +1 / −1 along the block axis they lie on
  const dirX = (cell.flipH ? -1 : 1) * (rot === 0 || rot === 90 ? 1 : -1), dirY = (cell.flipV ? -1 : 1) * (rot === 0 || rot === 270 ? 1 : -1);
  const bandsFor = (sizes, dir) => { const t = sizes.reduce((a, b) => a + b, 0) || 1, p = sizes.map(v => v / t); return dir < 0 ? p.reverse() : p; };
  const px = bandsFor(swap ? reg.rowH : reg.colW, dirX), py = bandsFor(swap ? reg.colW : reg.rowH, dirY);
  const even = p => p.every(v => Math.abs(v - 1 / p.length) < 1e-6);
  if (even(px) && even(py)) return items;
  const remap = (u, p) => {   // u in 0..1 along the frame → its new place, and the band's stretch
    const n = p.length, b = Math.min(n - 1, Math.max(0, Math.floor(u * n))), t = u * n - b;
    let start = 0; for (let k = 0; k < b; k++) start += p[k];
    return { u: start + t * p[b], k: p[b] * n };
  };
  return items.map(it => {
    const mx = remap((it.cx + W / 2) / W, px), my = remap((it.cy + H / 2) / H, py);
    const nr = ((it.rotation || 0) % 360 + 360) % 360, nswap = nr === 90 || nr === 270;   // a turned module: its own x is the frame's y
    return { ...it, cx: mx.u * W - W / 2, cy: my.u * H - H / 2, kx: (it.kx || 1) * (nswap ? my.k : mx.k), ky: (it.ky || 1) * (nswap ? mx.k : my.k) };
  });
}
// Fit › Repeat (Nov 26, 2026, backlog 1.4 — one Component for a band of any length): the Component is laid n times
// along the cell's long side, each copy at the size of the short side, n = round(length / copy length), at least 1.
// The copies make one strip (items centred on it, as a Component's own), which the cell then stretches to close the
// cell — at most half a copy's slack. W, H = the cell's box; a turn of 90° / 270° lays the strip along the frame's
// other axis, so it still runs along the cell. → { items, w, h, n } (n = 1: the items come back untouched).
export function repeatStrip(items, w, h, W, H, rotation) {
  const q = (((rotation || 0) % 360) + 360) % 360, swap = q === 90 || q === 270;
  const cw = swap ? H : W, ch = swap ? W : H;   // the cell in the Component's own frame
  if (!(w > 0 && h > 0 && cw > 0 && ch > 0)) return { items, w, h, n: 1 };
  const across = cw / ch >= w / h;   // the cell is longer than the Component across: repeat across, else down
  const n = Math.max(1, Math.round(across ? (cw / ch) / (w / h) : (ch / cw) / (h / w)));
  if (n === 1) return { items, w, h, n };
  const out = [];
  for (let k = 0; k < n; k++) {
    const d = (k - (n - 1) / 2) * (across ? w : h);
    items.forEach(it => out.push(across ? { ...it, cx: it.cx + d } : { ...it, cy: it.cy + d }));
  }
  return { items: out, w: across ? w * n : w, h: across ? h : h * n, n };
}
// resolveCellPlacement in a box that may be a spanning block: Fixed size scales by the block's length
// in cells (fixedK), everything else is unchanged. Every placement on the Symbol goes through here.
// Match cell (test): an Element drawn for a cell shape, laid exactly onto a cell of that shape — centred on
// the cell's centroid, scaled corner to corner, turned to the cell's pose (a down triangle, a pointy-top
// hexagon); the cell's own turn snaps to the shape's step. `poly` is relative to the cell's centre.
// null = the cell is not that shape (the caller falls back to Contain).
export function matchCellPlacement(shape, poly, cell) {
  if (!poly || shape === 'square') return null;
  const n = poly.length, want = shape === 'triangle' ? 3 : shape === 'hexagon' ? 6 : 0;
  if (want ? n !== want : n < 12) return null;
  const mx = poly.reduce((a, p) => a + p[0], 0) / n, my = poly.reduce((a, p) => a + p[1], 0) / n;
  const rs = poly.map(p => Math.hypot(p[0] - mx, p[1] - my)), R = rs.reduce((a, r) => a + r, 0) / n;
  if (!(R > 0) || (Math.max(...rs) - Math.min(...rs)) / R > 0.06) return null;
  const st = CELL_SHAPES[shape].step, k = (R / CELL_SHAPES[shape].R) * (cell.scale == null ? 1 : cell.scale);
  return { scaleX: k, scaleY: k, offsetX: mx, offsetY: my, rotate: mod360(polygonCellTurn(shape, poly, mx, my) + Math.round((cell.rotation || 0) / st) * st) };
}
// Fit › Repeat's placement: the strip stretched over the cell's box (Stretch's maths, with the cell's padding and
// Scale), its axes swapped back for a cell turned 90° / 270° — the strip was laid along the turned frame.
export function repeatPlacement(c, w, h, cell) {
  const q = (((cell.rotation || 0) % 360) + 360) % 360, swap = q === 90 || q === 270;
  const p = resolveCellPlacement(c.cellW, c.cellH, swap ? { w: h, h: w } : { w, h }, { ...cell, fitMode: 'fill' });
  return swap ? { ...p, scaleX: p.scaleY, scaleY: p.scaleX } : p;
}
export function placeInBox(c, natural, cell, poly, outline) {
  if (cell.fitMode === 'match' && natural === 100 && cell.source !== 'component') {
    const m = matchCellPlacement(cellShapeOf(cell.seedParams), poly, cell);
    if (m) return m;
  }
  const k = c && c.fixedK > 1 && cell.fitMode === 'fixed' ? c.fixedK : 1;
  const place = resolveCellPlacement(c.cellW, c.cellH, natural, k === 1 ? cell : { ...cell, fixedSize: (cell.fixedSize || 100) * k });
  return poly && cell.fitMode === 'contain' ? containInPolygon(c, natural, cell, poly, place, outline) : place;
}
// The real outline of a Seed's shape, as points about its 0..100 box centre (as drawn: the geometry's own
// normalisation), sampled along the path — so Contain in a polygon fits the SHAPE (a turned triangle, a star),
// not its square box. Cached per path. null → the box is used (a stack of layers, no DOM).
export const outlineCache = new Map();
export let outlineProbe = null;
export function seedOutline(geo) {
  if (!geo || geo.layers || !geo.d || typeof document === 'undefined') return null;
  const key = geo.d + '|' + geo.normTx + '|' + geo.normTy + '|' + geo.normScale;
  if (outlineCache.has(key)) return outlineCache.get(key);
  if (!outlineProbe) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    outlineProbe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.appendChild(outlineProbe); document.body.appendChild(svg);
  }
  let pts = null;
  try {
    outlineProbe.setAttribute('d', geo.d);
    const len = outlineProbe.getTotalLength(), N = 64, ns = geo.normScale || 1, tx = (geo.normTx || 0) * ns, ty = (geo.normTy || 0) * ns;
    pts = [];
    for (let n = 0; n < N; n++) { const q = outlineProbe.getPointAtLength(len * n / N); pts.push([tx + q.x * ns - 50, ty + q.y * ns - 50]); }
  } catch (e) { pts = null; }
  if (outlineCache.size > 500) outlineCache.clear();
  outlineCache.set(key, pts);
  return pts;
}
// A polygon cell's points relative to its centre (the point content is placed about); null on a rect grid.
export function cellPolygon(grid, i) {
  const raw = grid && grid.cellShape === 'polygon' && grid.cells[i];
  return raw && raw.points && raw.centroid ? raw.points.map(p => [p[0] - raw.centroid[0], p[1] - raw.centroid[1]]) : null;
}
// Contain in a polygon cell (hexagon, triangle, Voronoi…): the content's box — turned with the cell — must
// lie inside the SHAPE, not only inside its bounding box (a square contained in a hexagon's box sticks out
// of its slanted sides). The largest scale that fits, found by bisection at the cell's centre, then the
// Anchor slides it towards its side as far as it stays inside. It only shrinks what would stick out.
export function containInPolygon(c, natural, cell, poly, place, outline) {
  const inside = (x, y) => { let r = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const [xa, ya] = poly[a], [xb, yb] = poly[b]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) r = !r; } return r; };
  const base = resolveCellPlacement(c.cellW, c.cellH, natural, { ...cell, scale: 1, anchorX: 0, anchorY: 0 });
  const W = natural.w || natural, H = natural.h || natural, rad = (cell.rotation || 0) * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  // the content's points about its centre, in its natural units: the real outline (a Seed) or its box corners
  const pts = outline && outline.length ? outline.map(([x, y]) => [x * W / 100, y * H / 100]) : [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
  const sx0 = Math.abs(base.scaleX) * (cell.flipH ? -1 : 1), sy0 = Math.abs(base.scaleY) * (cell.flipV ? -1 : 1);
  const fits = (k, ox, oy) => pts.every(([px, py]) => { const x = px * sx0 * k, y = py * sy0 * k; return inside(ox + x * cos - y * sin, oy + x * sin + y * cos); });
  // Contain only shrinks what sticks out: the requested size (the box's contain × the cell's Scale) if it
  // already fits the shape, else the largest size that does. A Scale < 1 that fits is left as it is.
  const user = cell.scale == null ? 1 : cell.scale;
  let k = user;
  if (!fits(user, 0, 0)) { let lo = 0, hi = user; for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (fits(m, 0, 0)) lo = m; else hi = m; } k = lo * 0.999; }
  let ox = 0, oy = 0;
  const ax = cell.anchorX || 0, ay = cell.anchorY || 0;
  if (ax || ay) {   // slide towards the anchor while it still fits
    const R = Math.max(c.cellW, c.cellH);
    let a = 0, b = 1;
    for (let n = 0; n < 24; n++) { const m = (a + b) / 2; if (fits(k, ax * R * m, ay * R * m)) a = m; else b = m; }
    ox = ax * R * a; oy = ay * R * a;
  }
  return { ...place, scaleX: base.scaleX * k, scaleY: base.scaleY * k, offsetX: ox, offsetY: oy };
}
// Blend → Shared cells: a small cell covered by more than one aligned Component is drawn once, by the one
// Drawn by picks (nearest centre · alternate · first · last); the others drop it (and their Paper there).
export function shareComponentGridCells(grid, items) {
  const look = symbolLook(grid), p = { drawnBy: state.symbolOverlap.drawnBy };
  if (!look || !look.shared) return items;
  // Small cells are matched by position: buckets a quarter of a small cell wide, looked up with their neighbours,
  // so two centres a hair apart (float noise) are one cell and a bucket edge never splits it.
  const claims = [], buckets = new Map();
  let q = Infinity;
  items.forEach(it => { if (it.aligned && it.nestedItems && it.nestedItems.length) q = Math.min(q, Math.abs(it.scaleX) * it.nestedItems[0].cellSize / 400); });
  if (!isFinite(q)) return items;
  const claimAt = (x, y) => {
    const bx = Math.round(x / q), by = Math.round(y / q);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const list = buckets.get((bx + dx) + ',' + (by + dy));
      if (list) for (const c of list) if (Math.hypot(c.x - x, c.y - y) < q) return c;
    }
    const c = { x, y, list: [] }; claims.push(c);
    const key = bx + ',' + by; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(c);
    return c;
  };
  items.forEach((it, ii) => {
    if (it.type !== 'component' || !it.aligned || !it.nestedItems) return;   // only Components on the shared lattice share cells
    const a = it.rotation * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), k = Math.abs(it.scaleX);
    it.nestedItems.forEach((ni, j) => {
      const x = it.cx + k * (ni.cx * cos - ni.cy * sin), y = it.cy + k * (ni.cx * sin + ni.cy * cos);
      claimAt(x, y).list.push({ ii, j, d: Math.hypot(x - it.cx, y - it.cy) });
    });
  });
  const keep = items.map(it => (it.nestedItems ? new Set(it.nestedItems.map((_, j) => j)) : null));
  claims.forEach(c => {
    if (c.list.length < 2) return;
    const L = c.list.slice().sort((u, v) => u.ii - v.ii);
    const w = p.drawnBy === 'first' ? L[0] : p.drawnBy === 'last' ? L[L.length - 1]
      : p.drawnBy === 'alternate' ? L[Math.abs(Math.round(c.x / (4 * q)) + Math.round(c.y / (4 * q))) % L.length]
      : L.reduce((b, u) => (u.d < b.d - 1e-6 ? u : b));
    L.forEach(u => { if (u !== w) keep[u.ii].delete(u.j); });
  });
  return items.map((it, ii) => (keep[ii] && keep[ii].size !== it.nestedItems.length ? { ...it, nestedItems: it.nestedItems.filter((_, j) => keep[ii].has(j)) } : it));
}
// Matches the --danger token (tokens.css); a literal because it's
// baked into standalone SVG export strings + canvas strokeStyle.
export const MISSING_COMPONENT_COLOR = '#a03828';
export function missingComponentMarkupSVG(cx, cy, cellW, cellH) {
  const x = cx - cellW / 2, y = cy - cellH / 2;
  return `<g fill="none" stroke="${MISSING_COMPONENT_COLOR}" stroke-width="2">`
    + `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cellW.toFixed(2)}" height="${cellH.toFixed(2)}" stroke-dasharray="6 4"/>`
    + `<line x1="${x.toFixed(2)}" y1="${y.toFixed(2)}" x2="${(x + cellW).toFixed(2)}" y2="${(y + cellH).toFixed(2)}"/>`
    + `<line x1="${(x + cellW).toFixed(2)}" y1="${y.toFixed(2)}" x2="${x.toFixed(2)}" y2="${(y + cellH).toFixed(2)}"/>`
    + `</g>`;
}
// Same markup builder as buildSymbolSVG(), split out so Motion can hand it
// an already colour/scale-adjusted items array (same shape buildSymbolItems()
// returns, same .index into grid.cells) instead of always recomputing fresh
// from state.symbolCells — the one render path both the static and the
// live-motion view share.
// ── Seams between cells ──
// Two shapes that meet exactly on a cell border are each anti-aliased there, so
// at any zoom where the border falls inside a pixel their half-covered pixels
// add up to a light hairline. And every nested Component used to paint its own
// paper right before its ink — the next cell's paper, a hair wider than the cell
// after rounding, covered the previous cell's ink along the border: a 1px line
// on every row. Two fixes, shared by the SVG and the Canvas renderer: all nested
// papers are painted first, under all ink; and each cell's content (and its
// clip) reaches SYMBOL_BLEED beyond the border — ~0.1% of the page — so
// neighbours overlap instead of touching. Measured Oct 26, 2026: on a 4:5 page with 162 × 207 cells the ink grows
// 1.67 % across and 1.30 % down (the bleed over each side of a non-square cell), so every edge moves up to ~1 px and
// Clip to cell changes ~3.7 % of the pixels; cutting only (no stretch) brings back the seams between inks that meet
// exactly on a border (solid squares: 10–30 thousand light pixels). Diego kept the stretch.
// bounding-box centre − centroid of polygon cell i (0 for rect cells)
export function polygonBoxOffset(grid, i) {
  const raw = grid.cellShape === 'polygon' && grid.cells[i];
  if (!raw || !raw.points) return { x: 0, y: 0 };
  const xs = raw.points.map(p => p[0]), ys = raw.points.map(p => p[1]);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2 - raw.centroid[0], y: (Math.min(...ys) + Math.max(...ys)) / 2 - raw.centroid[1] };
}
export function symbolBleed(F) { return Math.max(0.5, 0.001 * Math.max(F.w, F.h)); }
// the same reach inside a nested Component, in its own units (its cells meet on seams too)
export function nestedBleed(it, d) { return d / Math.max(1e-6, Math.min(Math.abs(it.scaleX), Math.abs(it.scaleY))); }
// scale about the cell centre so the content reaches `d` past each side
export function cellBleed(c, d) { return { kx: 1 + 2 * d / Math.max(1e-6, c.cellW), ky: 1 + 2 * d / Math.max(1e-6, c.cellH) }; }
// the cell's clip outline, pushed out by `d`
// Clip to cell reaches twice the content's bleed (Oct 27, 2026 — Diego: "ci sono dei pixel tra le celle"): with the clip
// edge exactly on the bled content's edge, a GPU raster (the app's own browser) softened both edges at the same line and
// let the Paper below show through as a hairline between cells; one more bleed past the content keeps the edges apart
// (what a cell overflows still stops a hair past its neighbour's edge). Exports were clean either way.
export const CLIP_REACH = 2;
export function bleedCellOutline(grid, rawCell, F, d) {
  if (grid.cellShape === 'polygon') {
    const cx = rawCell.points.reduce((t, p) => t + p[0], 0) / rawCell.points.length, cy = rawCell.points.reduce((t, p) => t + p[1], 0) / rawCell.points.length;
    return { poly: rawCell.points.map(p => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1, k = 1.5 * d / l; return [F.X(p[0] + dx * k), F.Y(p[1] + dy * k)]; }) };
  }
  return { x: F.X(rawCell.x) - d, y: F.Y(rawCell.y) - d, w: rawCell.width + 2 * d, h: rawCell.height + 2 * d };
}
// One draw-op per cell: 'seed' carries its own geometry directly;
// 'component' carries the referenced Component's own resolved items
// (via the EXISTING, unmodified buildComponentItems) plus its natural
// frame size, so the render functions can nest a second nearly-
// identical transform layer around them — real vector, two levels deep.
// scaleX/scaleY already carry the flip sign, so render only ever consumes
// them directly — no separate flip check downstream.
// ── Modular spans (Oct 4, 2026) ─────────────────────────────────────
// A rectangular Component takes the Symbol cells its proportion asks for: its
// columns × rows reduced (1×4 → 1×4, 2×4 → 1×2, 2×3 → 2×3; a square one stays
// 1×1). Only on a regular rectangular Symbol grid (every column × row once — the
// Rectangular generator and its kin; never polygons, never merged bento cells).
// A cell opts in with `span: true` (Arrange and manual placement set it); where
// the block does not fit — the grid's edge, a cell already covered, a locked
// cell — the Component sits in its own cell, reduced, as before.
export function symbolLattice(grid) {
  if (!grid || grid.cellShape === 'polygon' || !grid.cells || !grid.cells.length) return null;
  if (live._symLattice.key === grid.cells) return live._symLattice.lat;
  const r3 = v => Math.round(v * 1000) / 1000;
  const xs = [...new Set(grid.cells.map(c => r3(c.x)))].sort((a, b) => a - b);
  const ys = [...new Set(grid.cells.map(c => r3(c.y)))].sort((a, b) => a - b);
  const at = new Array(xs.length * ys.length).fill(-1), col = [], row = [];
  let ok = xs.length * ys.length === grid.cells.length;
  grid.cells.forEach((c, i) => {
    const ci = xs.indexOf(r3(c.x)), ri = ys.indexOf(r3(c.y)), k = ri * xs.length + ci;
    if (!ok || ci < 0 || ri < 0 || at[k] !== -1) { ok = false; return; }
    at[k] = i; col[i] = ci; row[i] = ri;
  });
  const lat = ok ? { cols: xs.length, rows: ys.length, at: (c, r) => (c < 0 || r < 0 || c >= xs.length || r >= ys.length) ? -1 : at[r * xs.length + c], col, row } : null;
  live._symLattice = { key: grid.cells, lat };
  return lat;
}
// Who covers whom in the current Symbol: covered[k] = the anchor's index;
// region[i] = the anchor's block as a resolved centre + a raw rect.
export function symbolSpanLayout(grid, cells) {
  const out = { covered: {}, region: {} };
  const lat = symbolLattice(grid);
  if (!lat) return out;
  const taken = {}, centers = resolveGridCells(grid);
  cells.forEach((cell, i) => {
    if (!cell || cell.free || taken[i] != null || cell.source !== 'component') return;
    const mode = cellSpanMode(cell);
    if (mode === 'one') return;
    const sp = componentSpanOf(cell.componentName, cell.rotation, mode);
    if (sp[0] * sp[1] <= 1) return;
    // 'all' takes what is there (cut at the edge); 'fit' the whole block or nothing, as before
    const cut = mode === 'all' ? spanBlockCropped(lat, i, sp, taken, cells) : null;
    const block = cut ? cut.block : spanBlock(lat, i, sp, taken, cells);
    if (!block) return;
    const w = cut ? cut.w : sp[0], h = cut ? cut.h : sp[1];
    block.forEach(k => { taken[k] = i; if (k !== i) out.covered[k] = i; });
    const a = centers[block[0]], b = centers[block[block.length - 1]];
    const ra = grid.cells[block[0]], rb = grid.cells[block[block.length - 1]];
    // the block's own column widths / row heights, in order — its cells can differ (a border dragged by hand);
    // a cut block's missing columns / rows take the size of its last one
    const colW = [], rowH = [];
    for (let k = 0; k < sp[0]; k++) colW.push(centers[block[Math.min(k, w - 1)]].cellW);
    for (let k = 0; k < sp[1]; k++) rowH.push(centers[block[Math.min(k, h - 1) * w]].cellH);
    const x0 = a.cx - a.cellW / 2, y0 = a.cy - a.cellH / 2;
    let x1 = b.cx + b.cellW / 2, y1 = b.cy + b.cellH / 2;
    if (cut) {   // a cut block reaches on past the cells it covers by the grid's own step (cell + gutter)
      const c0 = lat.col[i], r0 = lat.row[i], nb = (dc, dr) => { const k = lat.at(c0 + dc, r0 + dr); return k >= 0 ? centers[k] : null; };
      const sx = nb(1, 0) ? nb(1, 0).cx - a.cx : nb(-1, 0) ? a.cx - nb(-1, 0).cx : a.cellW;
      const sy = nb(0, 1) ? nb(0, 1).cy - a.cy : nb(0, -1) ? a.cy - nb(0, -1).cy : a.cellH;
      x1 += (sp[0] - w) * sx; y1 += (sp[1] - h) * sy;
    }
    out.region[i] = {
      colW, rowH,
      // cut: the Component is placed in its whole block (c) but drawn only inside the cells it covers (raw)
      cut: !!cut && (w < sp[0] || h < sp[1]),
      // fixedK: the block's length in cells along its long side — Fixed size is a size PER CELL, so a 1×2
      // block holds its Component at the same scale per module as a square Component in one cell.
      c: { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cellW: x1 - x0, cellH: y1 - y0, cellSize: Math.min(x1 - x0, y1 - y0), fixedK: Math.max(sp[0], sp[1]) },
      raw: { x: ra.x, y: ra.y, width: rb.x + rb.width - ra.x, height: rb.y + rb.height - ra.y },
    };
  });
  return out;
}
export function cellSeedOutline(cell) {
  if (!cell || cell.source !== 'seed' || !SEED_TYPES[cell.seedType]) return null;
  return seedOutline(SEED_TYPES[cell.seedType].geometry(cell.seedParams || SYMBOL_SEED_DEFAULTS));
}
// The box each Symbol cell's content is placed in: its own cell, or — for a
// spanning Component — its whole block; null for a cell inside a block.
export function symbolCellBoxes(grid) {
  const res = resolveGridCells(grid), L = symbolSpanLayout(grid, state.symbolCells);
  return res.map((c, i) => L.covered[i] != null ? null : (L.region[i] ? L.region[i].c : c));
}
export function currentSpanLayout() { const g = getSymbolGrid(); return g ? symbolSpanLayout(g, state.symbolCells) : { covered: {}, region: {} }; }
export function buildSymbolItems() {
  const grid = getSymbolGrid();
  if (!grid) return [];
  const centers = resolveGridCells(grid);
  const F = symbolFrame(grid);
  const library = LIBRARY.read();
  const L = symbolSpanLayout(grid, state.symbolCells);
  const AL = alignedPlacements(grid, centers, F, library, L);
  const items = state.symbolCells.map((rawCell, i) => {
    if (L.covered[i] != null) return null;   // inside another cell's Component block
    const reg = L.region[i];
    // a free layer (§3): its own box on the sheet instead of a grid place
    const fb = rawCell && rawCell.free ? freeBox(rawCell, F) : null;
    const c = fb ? { cx: fb.cx - F.bx, cy: fb.cy - F.by, cellW: fb.w, cellH: fb.h, cellSize: Math.min(fb.w, fb.h) } : reg ? reg.c : centers[i];
    if (!c || !rawCell) return null;
    // A cell missing a field (an older entry, a hand-built one) draws with the
    // defaults instead of writing "rotate(undefined)" into the SVG.
    const cell = rawCell.rotation == null || rawCell.scale == null || rawCell.fitMode == null ? withPlacementDefaults(rawCell) : rawCell;
    let baseCx = F.bx + c.cx, baseCy = F.by + c.cy;
    // Fill sizes the content to the cell's bounding box, so it must sit on the box's
    // centre too — a polygon cell's centroid is off-centre when the cell is not
    // symmetric (a hexagon cut by the page margin, a triangle), which left an
    // uncovered strip. (Zero shift for symmetric cells and every Figure lattice.)
    if (!fb && (cell.fitMode === 'fill' || (cell.fitMode === 'repeat' && cell.source === 'component'))) { const off = polygonBoxOffset(grid, i); baseCx += off.x; baseCy += off.y; }
    if (cell.source === 'photo') {   // a photo or an SVG of your own (§3 step 3): a free layer only, through the Photo engine
      if (!fb) return null;
      return { type: 'photo', index: i, free: fb, cx: fb.cx, cy: fb.cy, rotation: cell.rotation || 0, w: fb.w, h: fb.h,
        scaleX: cell.flipH ? -1 : 1, scaleY: cell.flipV ? -1 : 1, photo: cell, dotK: Math.min(F.w, F.h) / Math.max(1e-6, Math.min(fb.w, fb.h)) };
    }
    if (cell.source === 'tape') {   // a Tape layer (masking tape, Phase 3): a free layer only; it cuts what is below it
      if (!fb) return null;
      return { type: 'tape', index: i, free: fb, cx: fb.cx, cy: fb.cy, rotation: cell.rotation || 0, w: fb.w, h: fb.h,
        scaleX: cell.flipH ? -1 : 1, scaleY: cell.flipV ? -1 : 1,
        tape: { ...patternOf(cell.tape), mode: tapeMode(cell.tape), ink: cell.tape ? cell.tape.ink : undefined } };   // mode · ink: the Tape's own, not Pattern keys
    }
    if (cell.source === 'empty') return null;   // a deliberate hole — nothing is drawn, the cell stays selectable
    if (cell.source === 'component') {
      const entry = library[cell.componentName];
      // A cell can end up pointing at a Component that no longer exists
      // (deleted from the Library after being referenced) — this used to
      // silently drop the cell (filtered out below, zero visual trace, no
      // console error), which reads as data loss rather than a fixable
      // problem. A visible placeholder — same size/position as the real
      // content would have had — makes the gap discoverable instead,
      // including in exported files, where silently missing content is
      // worse than a visible "this needs fixing" marker.
      if (!entry) return { type: 'missing', index: i, cx: baseCx, cy: baseCy, cellW: c.cellW, cellH: c.cellH };
      const nestedSize = frameSize(entry.grid);
      // A rectangular Component (columns ≠ rows) is placed by its own tight box,
      // so Fill doesn't stretch its letterbox bands into the cell.
      const nd = frameDims(entry.grid), nestedW = nd.w === nd.h ? nestedSize : nd.w, nestedH = nd.w === nd.h ? nestedSize : nd.h;
      // Colours from the ENTRY's own saved palette, not the live one —
      // same fix renderLibrary()'s own thumbnails already need, since
      // buildComponentItems()'s color field always reads the live
      // colorAt(), not any particular saved snapshot's colours.
      // A cell may recolour its Component (cell.colourway, written by Suggest's Recolour).
      // …or the Symbol's Palette does, by slot (Keep own colours off, Dec 1, 2026): ink n → the Symbol's ink n, its Paper
      const cw = cell.colourway || (symbolSlotOn() && !cell.colorsSet && entry.colors && entry.colors.length ? { colors: slotInks(entry.colors, entry.inkShades), paper: isPaperNone(entry.paperColor) ? entry.paperColor : state.paperColor, slot: true }   /* a transparent Paper stays transparent (Diego, Dec 2, 2026) */ : null);
      const own = cw ? { ...entry, colors: cw.colors, paperColor: cw.paper } : entry;
      // its own shading travels with its colours (Nov 20, 2026); a colourway (Recolour, a Palette node) keeps it by place —
      // from the entry's own shading, else the live Palette's for the entry's inks; by slot, a Symbol ink shaded in the
      // Symbol's Palette takes that shading
      if (!cw) registerEntryShades(own.colors, entry.inkShades);
      else registerEntryShades(own.colors, cw.shades ? cw.shades : cw.slot ? slotShades(entry.colors, entry.inkShades, own.colors) : shadesFollow(entry.colors || state.colors, entry.inkShades || state.inkShades, own.colors));
      let nestedItems = buildComponentItems({ cells: entry.component.cells }, entry.grid).map(entryItemInk(own, own !== entry ? entry.colors : null));
      // Fit › Repeat: the Component as a strip of copies along the cell, then stretched to close it
      const rep = !fb && cell.fitMode === 'repeat';
      let rW = nestedW, rH = nestedH, rSize = nestedSize;
      if (rep) { const st = repeatStrip(nestedItems, nestedW, nestedH, c.cellW, c.cellH, cell.rotation); nestedItems = st.items; rW = st.w; rH = st.h; rSize = Math.max(rW, rH); }
      if (reg) nestedItems = modulesToBlockCells(nestedItems, rW, rH, reg, cell);
      // A cell-shape Component set to Match cell sits on the Symbol's shared small-cell lattice (alignedPlacements).
      const al = fb ? null : AL.get(i);
      if (!reg && !al) nestedItems = drawOrder(nestedItems);   // its Overlap: who is on top, a Seamless repeat's copies (Oct 26, 2026)
      const place = fb ? freePlace(fb, nestedW, nestedH) : al || (rep ? repeatPlacement(c, rW, rH, cell) : placeInBox(c, nestedW === nestedH ? nestedSize : { w: nestedW, h: nestedH }, cell, reg ? null : cellPolygon(grid, i)));
      return {
        type: 'component', index: i, region: reg || null, ...(fb ? { free: fb } : {}), frameW: nestedW, frameH: nestedH, cx: baseCx + place.offsetX, cy: baseCy + place.offsetY, rotation: place.rotate != null ? place.rotate : cell.rotation,
        scaleX: place.scaleX * (!al && cell.flipH ? -1 : 1), scaleY: place.scaleY * (!al && cell.flipV ? -1 : 1), aligned: !!al,
        nestedItems, nestedSeed: entry.seed, nestedSize: rSize, nestedW: rW, nestedH: rH, repeat: rep || undefined, nestedBlend: entry.blend === 'multiply', nestedClip: !!entry.clip, nestedPaper: own.paperColor, nestedColors: own.colors, nestedAppearance: { ...entry.appearance, ...(live.variantAppearance || {}), ...(cell.appearancePatch || {}) },
      };
    }
    // a cell may carry the Element's own settings (seedParams); otherwise the plain default shape
    const geo = SEED_TYPES[cell.seedType].geometry(cell.seedParams || SYMBOL_SEED_DEFAULTS);
    // a Rectangle Element is placed by its box, not the 0..100 square (Oct 23, 2026): Contain fills the cell's matching side,
    // Stretch / Cover / Fixed read its width × height
    const ea = cellAspectOf(cell.seedParams), eb = ea !== 1 ? elementBox(ea) : null;
    const place = fb ? freePlace(fb, 100, 100) : placeInBox(c, eb ? { w: eb.w, h: eb.h } : 100, cell, cellPolygon(grid, i), cellPolygon(grid, i) && cell.fitMode === 'contain' ? seedOutline(geo) : null);
    return {
      type: 'seed', index: i, ...(fb ? { free: fb } : {}), cx: baseCx + place.offsetX, cy: baseCy + place.offsetY, rotation: place.rotate != null ? place.rotate : cell.rotation,
      scaleX: place.scaleX * (cell.flipH ? -1 : 1), scaleY: place.scaleY * (cell.flipV ? -1 : 1),
      color: cellInk(cell, i), geo, inks: cellSlot(cell) ? registerEntryShades(cellInks(cell), slotShades(cell.ownColors, cell.ownShades, cellInks(cell))) : registerEntryShades(cellOwnInks(cell), cell.ownShades), cellShape: cellShapeOf(cell.seedParams),   // inks: a saved Element's own palette (Colour by → Palette in order, `own`)
      // …and its own Paper (colour + texture), drawn under it in the Element's 0..100 frame, like a Component's paper
      ownPaper: !symbolSlotOn() && ownByRule(cell) && cell.ownPaper ? cell.ownPaper : null, ownAppearance: (cell.colorsSet ? ownByRule(cell) || symbolSlotOn() : cellInks(cell)) ? cell.ownAppearance : null,   // by slot its Paper is the Symbol's
      // the look it draws with: a saved Element's own appearance (Style — Fill / Stroke / Pattern —, stretch, scale) travels
      // with it whatever the colour rule — a Palette recolours it, it never restyles it (Diego, Oct 9, 2026: a Pattern
      // Element drew filled in a Figure) — + a cell's own appearance patch (the Figure graph's Pattern fill) over it
      cellAppearance: cell.appearancePatch || cell.ownAppearance ? { ...(cell.ownAppearance || getElementAppearance()), ...(cell.appearancePatch || {}) } : null,
    };
  }).filter(Boolean);
  // Overlap: each content grows past its cell — by its own Overlap, else the Symbol's (aligned Components grow their lattice instead)
  const grown = items.map(it => { const grow = (it.type === 'seed' || it.type === 'component') && !it.aligned && !it.free ? overlapGrowth(state.symbolCells[it.index]) : 1;
    return grow === 1 ? it : { ...it, scaleX: it.scaleX * grow, scaleY: it.scaleY * grow }; });
  return withCellOrder(shareComponentGridCells(grid, grown));
}
// A photo layer's plan: the Photo engine for its box (the box's own proportion, no crop when it keeps the file's); its
// Dot size measured against the sheet's shorter side, so sizing the layer never coarsens its dots (DS consult). null while
// the file decodes (live.onPhotoReady draws again).
function freePhotoPlan(it) {
  const c = it.photo;
  return photoPlan({ photoId: c.photoId, photoLook: c.photoLook || 'normal', photoAlg: c.photoAlg || 'fs', photoContrast: c.photoContrast || 0,
    photoDot: (c.photoDot || 1) * it.dotK, photoSize: 100, photoMx: 0, photoMy: 0 }, it.w / Math.max(1e-6, it.h));
}
const freePhotoTf = it => `translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${it.scaleX},${it.scaleY}) translate(${(-it.w / 2).toFixed(2)},${(-it.h / 2).toFixed(2)})`;
// A Tape layer (masking tape, Phase 3 — Dec 5, 2026): its Pattern laid in the layer's box and cut out of everything
// drawn before it (lower z), down to the Symbol's Paper — a gradient Paper shows through the lines. Cut out: the box is
// the hole and the lines keep what is below. Its frame keeps 100 = the box's shorter side (one scale, so the tape's
// width never stretches); the box spans 50 ± W/2, 50 ± H/2 in it.
export function tapeFrame(it) {
  const k = Math.max(1e-6, Math.min(it.w, it.h)) / 100, W = it.w / k, H = it.h / k;
  const tf = `translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${(it.scaleX * k).toFixed(5)},${(it.scaleY * k).toFixed(5)}) translate(-50,-50)`;
  const x = 50 - W / 2, y = 50 - H / 2;
  return { tf, W, H, x, y, ext: { cx: 50, cy: 50, r: Math.hypot(W, H) / 2 },
    shape: { d: `M${x.toFixed(2)} ${y.toFixed(2)}H${(x + W).toFixed(2)}V${(y + H).toFixed(2)}H${x.toFixed(2)}Z`, t: '' } };
}
export function tapeMaskSVG(it, id, F) {
  const T = tapeFrame(it), pg = patternGeometry(it.tape, T.ext, T.shape);
  const all = `x="${(-F.w).toFixed(2)}" y="${(-F.h).toFixed(2)}" width="${(3 * F.w).toFixed(2)}" height="${(3 * F.h).toFixed(2)}"`;
  const out = tapeMode(it.tape) === 'cutout', box = `<path d="${T.shape.d}"`;
  const lines = pg.d ? `<g clip-path="url(#${id}c)"><path d="${pg.d}" ${patternAttrs(pg, out ? 'white' : 'black', out ? 'cut' : 'mask')}/></g>` : '';
  return `<mask id="${id}" maskUnits="userSpaceOnUse" ${all}><rect ${all} fill="white"/><g transform="${T.tf}"><clipPath id="${id}c">${box}/></clipPath>`
    + (out ? `${box} fill="black"/>` : '') + lines + `</g></mask>`;
}
// A Tape in Ink mode (Dec 6, 2026 — O-147…O-149: the Tape as a filler): its Pattern lines in a Palette ink (by index, so a
// Palette edit, a colourway and Plates follow; the last ink by default), clipped to its box, tagged as lines to paint
// (the Tape template's `fill`).
export const tapeMode = t => (t && (t.mode === 'ink' || t.mode === 'cutout' || t.mode === 'cut') ? t.mode : t && t.patCut ? 'cutout' : 'cut');
export function tapeInk(t) {
  const pal = live.inkPaletteOverride || state.colors, i = t && t.ink != null ? +t.ink : pal.length - 1;
  return pal[((i % pal.length) + pal.length) % pal.length];
}
export function tapeInkSVG(it, id, F) {
  const T = tapeFrame(it), pg = patternGeometry(it.tape, T.ext, T.shape);
  if (!pg.d) return '';
  return `<g transform="${T.tf}"><clipPath id="${id}c"><path d="${T.shape.d}"/></clipPath><g clip-path="url(#${id}c)"><path d="${pg.d}" ${patternAttrs(pg, tapeInk(it.tape), 'fill')}/></g></g>`;
}
// A free layer's box on the sheet (§3), in the drawing's units: centre, size, turn (the cell's own Rotation).
export const symbolHasTape = () => state.symbolCells.some(c => c && c.free && c.source === 'tape');
export function freeBox(cell, F) { const f = cell.free; return { cx: f.x * F.w, cy: f.y * F.h, w: f.w * F.w, h: f.h * F.h, rotation: cell.rotation || 0 }; }
// …and the content's frame (fw × fh) stretched onto it; flips and the turn are the cell's, as in a grid cell.
function freePlace(fb, fw, fh) { return { offsetX: 0, offsetY: 0, scaleX: fb.w / Math.max(1e-6, fw), scaleY: fb.h / Math.max(1e-6, fh) }; }
// Front / back (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §1): a cell's own order (`z`, Bring forward / Send backward) — the
// items drawn by (z, reading order). Shared cells has already chosen by reading order (Drawn by keeps the index — Q1). A
// Symbol with no own order keeps the same list (byte-identical drawings).
function withCellOrder(items) {
  const zOf = it => (state.symbolCells[it.index] && state.symbolCells[it.index].z) || 0;
  if (!items.some(it => zOf(it))) return items;
  return items.map((it, k) => ({ it: zOf(it) ? { ...it, z: zOf(it) } : it, k })).sort((a, b) => (a.it.z || 0) - (b.it.z || 0) || a.k - b.k).map(x => x.it);
}
// Draw ink with `draw(g)`; with `multiply`, on its own layer first, then multiplied onto the page as one ink
// (the canvas twin of an SVG mix-blend-mode group).
export function inkLayer(ctx, multiply, draw) {
  if (!multiply) { draw(ctx); return; }
  const layer = offscreenCanvas(ctx.canvas.width, ctx.canvas.height), g = layer.getContext('2d');
  g.setTransform(ctx.getTransform());
  draw(g);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(layer, 0, 0); ctx.restore();
}
// Only meaningful while "Clip to cell" is off (clipping already makes the
// question moot). Reuses the exact resolveCellPlacement() output already
// computed for real placement — an axis-aligned-footprint check, same
// disclosed approximation symbolCellBounds() already uses for hex/polygon
// cells elsewhere in this feature (rotation isn't accounted for precisely).
export function cellOverflowInfo(index, resolvedCells) {
  const grid = getSymbolGrid();
  const cell = state.symbolCells[index];
  if (!grid || !cell) return false;
  // Cover is BY DESIGN "over" one axis whenever the cell's aspect ratio
  // doesn't exactly match the content's own — that's what lets it fill the
  // cell with no gaps (pair with Clip to cell to crop it). Flagging that as
  // an overflow warning would fire on almost every Cover cell for no reason;
  // this check exists to catch a genuine surprise (Fixed outgrowing a
  // shrunk cell), which Cover never does — including an axis-locked one
  // (coverAxis 'x'/'y'): locking to whichever axis already had the larger
  // ratio reproduces auto's own scale exactly (same overshoot auto already
  // gets a pass on); locking to the smaller-ratio axis only ever UNDERFILLS
  // the other axis (a visible gap, same as Contain's gaps — never flagged),
  // it can never overshoot beyond what auto itself already would. Verified:
  // there is no coverAxis value that introduces an overshoot auto doesn't
  // already have, so the exemption stays unconditional for every Cover cell.
  if (cell.fitMode === 'cover' || cell.fitMode === 'repeat') return false;   // Repeat stretches to the cell: it never outgrows it
  const c = (resolvedCells || resolveGridCells(grid))[index];
  if (!c) return false;
  let natural = 100;
  if (cell.source === 'component') {
    const entry = LIBRARY.peek()[cell.componentName];   // per cell: peek, not a full parse each
    if (!entry) return false; // missing-reference placeholder — no fit math to check
    const nd = frameDims(entry.grid);
    natural = nd.w === nd.h ? frameSize(entry.grid) : { w: nd.w, h: nd.h };
  }
  if (cell.source === 'empty') return false;
  const poly = currentSpanLayout().region[index] ? null : cellPolygon(grid, index);
  const place = placeInBox(c, natural, cell, poly, poly ? cellSeedOutline(cell) : null);
  const itemW = (natural.w || natural) * place.scaleX, itemH = (natural.h || natural) * place.scaleY;
  return itemW > c.cellW + 0.01 || itemH > c.cellH + 0.01;
}
export function seedMarkupSVG(cx, cy, rotation, sx, sy, geo, color) {
  return `<g transform="translate(${cx.toFixed(2)},${cy.toFixed(2)}) rotate(${rotation}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(-50,-50)">`
    + elementPathMarkup(geo, color) + `</g>`;
}
// data-cell-index on each cell's own wrapping <g> is a preview-only hook
// for click-to-select (see bindSymbolCanvasSelection) — harmless in the
// exported file (an unknown data attribute, no click handlers attached
// to a downloaded SVG), never stripped, since export calls this exact
// function directly with nothing else layered on top.
export function buildSymbolSVG() {
  const grid = getSymbolGrid();
  if (!grid) return '';
  return symbolSVGFromItems(buildSymbolItems());
}
export function symbolSVGFromItems(items) {
  const drawId = nextDrawId(), ownOrder = items.some(it => it && it.z);   // Front / back: cell by cell
  const hasTape = items.some(it => it && it.type === 'tape');   // a Tape layer: everything cell by cell, so it knows what is below it
  let afterTape = false, papersInBody = false;   // papersInBody: past an Ink-mode Tape, a cell's Paper goes in order (over its lines)
  const grid = getSymbolGrid();
  if (!grid) return '';
  const F = symbolFrame(grid);
  // The overdraw belongs to the clip: clipped, a cell's content reaches a hair past its edge and the clip (pushed
  // out the same hair) decides where it stops, so neighbours overlap instead of leaving a seam. Unclipped there is
  // nothing to stop it — the Symbol's reach and the nested Component's add up, and every cell is drawn about 0.2%
  // of the page too large, over its neighbours and past the grid. So unclipped content is drawn at its true size.
  const B0 = symbolBleed(F), bleedOf = it => (cellClips(state.symbolCells[it.index]) ? B0 : 0), centers = resolveGridCells(grid);
  // A cell's own Paper the same colour as the Symbol's, under a Symbol Paper pattern, is not painted (Oct 27, 2026 — Diego:
  // "su symbol ho provato a cambiare il pattern ma non lo visualizza"): it adds nothing but covers the Symbol's pattern
  // (a photo, an Element tile, lines), so a Symbol full of Components hid it everywhere. A different Paper stays its own.
  const hidesPattern = (paper, l = look) => !l && !!getElementAppearance().ground && String(paper).toLowerCase() === String(state.paperColor).toLowerCase();
  const look = symbolLook(grid);   // Component grid with Overlap: Normal = each Component's Paper right under its own ink; Multiply = no Paper, inks multiply
  const lookOf = it => cellLook(state.symbolCells[it.index], look);   // a cell's own Blend (Dec 2, 2026)
  let defs = '';
  let nClip = 0;
  const weaveMasks = new Map();   // Interlace: one mask per distinct cover, shared by every cell that holds the same Component (its units are the Component's)
  const upper = [];   // layer passes 1… of every Component cell, after every cell's first pass
  let papers = '';   // every nested Component's own paper, painted before any ink
  let body = '';
  // Cast (Nov 22, 2026 — as the Component step): the casts on the Paper of every cell before any ink, each cell's casts
  // on the shapes right before it. Cut at the cell = the cell the shape sits in (a Component's own cell, or the
  // Element's in a Symbol cell); Spill over = no clip, the Symbol's Clip to cell included.
  const kinds = castKindsAll(), prevCast = live.castPass, onShapes = kinds ? kinds.filter(k => k.fall === 'shapes') : [];
  const seedCut = it => it.cellShape && it.cellShape !== 'square' ? `<polygon points="${CELL_SHAPES[it.cellShape].poly.map(p => p.join(',')).join(' ')}"/>` : '<rect width="100" height="100"/>';
  const castSeed = (it, k) => {
    live.castPass = k;
    const draw = () => elementPathMarkup(it.geo, it.color);
    let m = withEntryInks(it.inks, () => it.cellAppearance ? withAppearance(it.cellAppearance, draw) : draw());
    if (m && k.edge === 'cell') { const id = 'scut-' + nextDrawId(); m = `<clipPath id="${id}">${seedCut(it)}</clipPath><g clip-path="url(#${id})">${m}</g>`; }
    return m ? `<g transform="translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${it.scaleX.toFixed(4)},${it.scaleY.toFixed(4)}) translate(-50,-50)">${m}</g>` : '';
  };
  const castNested = (it, ni, k, geo, pass, nBleed) => {
    live.castPass = k;
    const nhx = it.nestedW / 2, nhy = it.nestedH / 2, nfit = ni.cellSize / 100, nk = 1 + 2 * nBleed / Math.max(1e-6, ni.cellSize);
    const nsx = (ni.flipH ? -1 : 1) * ni.scale * nfit * nk * (ni.kx || 1), nsy = (ni.flipV ? -1 : 1) * ni.scale * nfit * nk * (ni.ky || 1);
    const niGeo = pass || (ni.content ? resolveItemGeo(ni, geo) : geo), niApp = ni.content && ni.content.appearance ? ni.content.appearance : it.nestedAppearance;
    let m = withEntryInks(it.nestedColors, () => withAppearance(niApp, () => elementPathMarkup(niGeo, ni.color)));
    if (!m) return '';
    m = `<g transform="translate(${(nhx + ni.cx + (ni.dx || 0)).toFixed(2)},${(nhy + ni.cy + (ni.dy || 0)).toFixed(2)}) rotate(${ni.rotation}) scale(${nsx.toFixed(4)},${nsy.toFixed(4)}) translate(-50,-50)">${m}</g>`;
    if (k.edge === 'cell') { const id = 'ncst-' + nextDrawId(); m = `<clipPath id="${id}">${cellClipShape(ni, nhx, nhy)}</clipPath><g clip-path="url(#${id})">${m}</g>`; }
    return m;
  };
  const nestedTf = it => `translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${it.scaleX.toFixed(4)},${it.scaleY.toFixed(4)}) translate(${(-it.nestedW / 2).toFixed(2)},${(-it.nestedH / 2).toFixed(2)})`;
  let casts = '';
  const castList = items.map(() => '');   // the casts on the Paper, item by item (a Tape cuts only the ones below it)
  let castsAll = '';   // …and in the order of before (kind by kind), for a Symbol with no Tape
  try {
  if (kinds) {
    for (const k of kinds.filter(q => q.fall === 'paper')) items.forEach((it, p) => {
      const before = castList[p];
      if (it.type === 'seed') castList[p] += castSeed(it, k);
      else if (it.type === 'component') {
        const geo = SEED_TYPES[it.nestedSeed.type].geometry(it.nestedSeed), nb = nestedBleed(it, bleedOf(it));
        const m = it.nestedItems.filter(ni => !ni.empty).map(ni => castNested(it, ni, k, geo, null, nb)).join('');
        if (m) castList[p] += `<g transform="${nestedTf(it)}">${m}</g>`;
      }
      castsAll += castList[p].slice(before.length);
    });
    live.castPass = 'none';
  }
  const tapeAt = items.map((it, p) => (it.type === 'tape' ? p : -1)).filter(p => p >= 0);
  casts = tapeAt.length ? castList.slice(0, tapeAt[0]).join('') : castsAll;
  items.forEach((it, pos) => {
    if (it.type === 'tape' && tapeMode(it.tape) === 'ink') {   // Ink (O-147…O-149): its lines drawn in an ink over what is under it — no mask
      const b = it.free, next = tapeAt.find(p => p > pos);
      body += tapeInkSVG(it, 'tape-' + it.index + '-' + drawId, F)
        + `<g data-cell-index="${it.index}"><rect x="${(-b.w / 2).toFixed(2)}" y="${(-b.h / 2).toFixed(2)}" width="${b.w.toFixed(2)}" height="${b.h.toFixed(2)}" fill="transparent" transform="translate(${b.cx.toFixed(2)},${b.cy.toFixed(2)}) rotate(${b.rotation})"/></g>`
        + castList.slice(pos + 1, next == null ? items.length : next).join('');   // the casts of the items above it, over its lines
      papersInBody = true;
      return;
    }
    if (it.type === 'tape') {   // cut what is drawn so far (Papers, casts, ink); the Symbol's Paper is outside, so it shows
      const id = 'tape-' + it.index + '-' + drawId, b = it.free, next = tapeAt.find(p => p > pos);
      // the first Tape lays a copy of the Symbol's Paper under what it cuts: a mask isolates its group, and a cell's
      // Blend › Multiply must still multiply with the Paper, not with nothing; the holes show the same Paper
      const under = afterTape ? '' : `<rect width="${F.w}" height="${F.h}" fill="${state.paperColor}"/>` + paperPatternSVG(F.w, F.h);
      body = tapeMaskSVG(it, id, F) + `<g mask="url(#${id})">${under}${papers}${casts}${body}</g>`
        + `<g data-cell-index="${it.index}"><rect x="${(-b.w / 2).toFixed(2)}" y="${(-b.h / 2).toFixed(2)}" width="${b.w.toFixed(2)}" height="${b.h.toFixed(2)}" fill="transparent" transform="translate(${b.cx.toFixed(2)},${b.cy.toFixed(2)}) rotate(${b.rotation})"/></g>`
        + castList.slice(pos + 1, next == null ? items.length : next).join('');   // the casts of the items above it, uncut (the next Tape cuts its own)
      papers = ''; casts = ''; afterTape = true;
      return;
    }
    const lk = lookOf(it);
    let cellMarkup, paperMarkup = '', groundMarkup = '', later = null;   // groundMarkup: a Component's Paper texture alone (kept under Multiply)
    if (it.type === 'missing') {
      cellMarkup = missingComponentMarkupSVG(it.cx, it.cy, it.cellW, it.cellH);
    } else if (it.type === 'photo') {
      const plan = freePhotoPlan(it);
      cellMarkup = plan ? `<g transform="${freePhotoTf(it)}">${photoImageTag(plan, it.w, it.h)}</g>` : '';
    } else if (it.type === 'seed') {
      const draw = () => seedMarkupSVG(it.cx, it.cy, it.rotation, it.scaleX, it.scaleY, it.geo, it.color);
      const own = onShapes.map(k => castSeed(it, k)).join('');
      if (onShapes.length) live.castPass = 'none';
      cellMarkup = own + withEntryInks(it.inks, () => it.cellAppearance ? withAppearance(it.cellAppearance, draw) : draw());
      if (it.ownPaper) {   // a saved Element's own Paper + texture, as its library thumbnail shows it
        const ground = withEntryInks(it.inks, () => withAppearance(it.ownAppearance, () => paperPatternSVG(100, 100, true)));
        paperMarkup = `<g transform="translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${it.scaleX.toFixed(4)},${it.scaleY.toFixed(4)}) translate(-50,-50)">`
          + clipToCellShapes(it.cellShape && it.cellShape !== 'square' ? [CELL_SHAPES[it.cellShape].poly] : null,
            (isPaperNone(it.ownPaper) || hidesPattern(it.ownPaper, lk) ? '' : `<rect width="100" height="100" fill="${it.ownPaper}"/>`) + ground) + `</g>`;
      }
    } else {
      const geo = SEED_TYPES[it.nestedSeed.type].geometry(it.nestedSeed);
      const nhx = it.nestedW / 2, nhy = it.nestedH / 2;
      const nBleed = nestedBleed(it, bleedOf(it));
      // As on the Component step (Oct 12, 2026): the Component's layers drawn layer by layer — and, with no Overlap look,
      // across the whole Symbol (pass j of every cell before pass j+1) — and its own Clip to cell cutting each of its cells
      // within the Component: always (it looks as on its own step); across the Symbol's cells only with no Overlap look —
      // interleave (each Component's Paper right under its own ink) / Multiply keep the cell-by-cell order (Oct 13, 2026)
      const passes = layerPasses(geo, it.nestedItems), across = passes && !lk && !ownOrder && !hasTape;   // an own order: cell by cell (D2)
      // Interlace (Oct 27, 2026 — Diego: "fai funzionare Interlace dentro il Symbol"; gallery tiles 32–33): as on the
      // Component step, each cell cut by a mask of the neighbours over it, in the nested Component's own units
      const weave = !passes && it.nestedItems.length && it.nestedItems[0].ov && it.nestedItems[0].ov.top === 'weave';
      const innerFor = pass => {
        let inner = '';
        const ones = weave ? [] : null;
        for (const ni of it.nestedItems) {
          if (ni.empty) { if (ones) ones.push(''); continue; }
          const nfit = ni.cellSize / 100, nk = 1 + 2 * nBleed / Math.max(1e-6, ni.cellSize);   // the Component's own cells overlap too
          const nsx = (ni.flipH ? -1 : 1) * ni.scale * nfit * nk * (ni.kx || 1), nsy = (ni.flipV ? -1 : 1) * ni.scale * nfit * nk * (ni.ky || 1);   // kx/ky: a module stretched to its own block cell
          // a cell the Component was edited in (Component Edit mode) carries its own Element + Appearance: draw that, not the Component's one shared Element
          const niGeo = pass || (ni.content ? resolveItemGeo(ni, geo) : geo), niApp = ni.content && ni.content.appearance ? ni.content.appearance : it.nestedAppearance;
          const ownCast = onShapes.map(k => castNested(it, ni, k, geo, pass, nBleed)).join('');
          if (onShapes.length) live.castPass = 'none';
          let one = withEntryInks(it.nestedColors, () => withAppearance(niApp, () => seedMarkupSVG(nhx + ni.cx + (ni.dx || 0), nhy + ni.cy + (ni.dy || 0), ni.rotation, nsx, nsy, niGeo, ni.color)));
          if (it.nestedClip) { const cid = 'ncut-' + it.index + '-' + drawId + '-' + (nClip++); one = `<clipPath id="${cid}">${cellClipShape(ni, nhx, nhy)}</clipPath><g clip-path="url(#${cid})">${one}</g>`; }
          one = ownCast + (it.nestedBlend ? `<g style="mix-blend-mode:multiply">${one}</g>` : one);   // the Component's own Blend → Multiply
          if (ones) ones.push(one); else inner += one;
        }
        if (ones) {
          const covers = weaveCovers(it.nestedItems), sil = j => ones[j].replace(/\sid="[^"]*"/g, '');
          ones.forEach((one, k) => {
            if (!one) return;
            if (!covers[k].length) { inner += one; return; }
            const ni = it.nestedItems[k], r = (ni.ov.margin || 0) * ni.cellSize, pad = r + ni.cellSize, cover = covers[k].map(sil).join('');
            const box = `x="${(-pad).toFixed(2)}" y="${(-pad).toFixed(2)}" width="${(it.nestedW + 2 * pad).toFixed(2)}" height="${(it.nestedH + 2 * pad).toFixed(2)}"`, key = box + r + cover;
            let mid = weaveMasks.get(key);
            if (!mid) {
              mid = 'nweave-' + it.index + '-' + drawId + '-' + k; weaveMasks.set(key, mid);
              const grow = `<filter id="${mid}f" filterUnits="userSpaceOnUse" ${box}><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/>${r > 0 ? `<feMorphology operator="dilate" radius="${r.toFixed(2)}"/>` : ''}</filter>`;
              inner += `<mask id="${mid}" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#ffffff"/>${grow}<g filter="url(#${mid}f)">${cover}</g></mask>`;
            }
            inner += `<g mask="url(#${mid})">${one}</g>`;
          });
        }
        return inner;
      };
      const tf = `translate(${it.cx.toFixed(2)},${it.cy.toFixed(2)}) rotate(${it.rotation}) scale(${it.scaleX.toFixed(4)},${it.scaleY.toFixed(4)}) translate(${(-nhx).toFixed(2)},${(-nhy).toFixed(2)})`;
      cellMarkup = passes && !across ? passes.map(innerFor).join('') : innerFor(passes ? passes[0] : null);
      if (it.nestedItems.some(ni => ni.copy)) { const wid = 'nwrap-' + it.index + '-' + drawId, h = 0.5 / Math.max(1e-6, Math.min(Math.abs(it.scaleX), Math.abs(it.scaleY))); cellMarkup = `<clipPath id="${wid}"><rect x="${(-h).toFixed(3)}" y="${(-h).toFixed(3)}" width="${(it.nestedW + 2 * h).toFixed(2)}" height="${(it.nestedH + 2 * h).toFixed(2)}"/></clipPath><g clip-path="url(#${wid})">${cellMarkup}</g>`; }   // a Seamless repeat: one period
      cellMarkup = `<g transform="${tf}">${cellMarkup}</g>`;
      if (across) later = passes.slice(1).map(p => `<g transform="${tf}">${innerFor(p)}</g>`);
      // the nested Component's own Ground pattern sits on its paper, under all ink
      const ground = withEntryInks(it.nestedColors, () => withAppearance(it.nestedAppearance, () => paperPatternSVG(it.nestedW, it.nestedH, true)));
      paperMarkup = `<g transform="${tf}">${clipToCellShapes(!it.region && it.nestedItems.length && it.nestedItems[0].poly ? it.nestedItems.map(ni => ni.poly) : null,
        `${hidesPattern(it.nestedPaper, lk) ? '' : `<rect width="${it.nestedW}" height="${it.nestedH}" fill="${it.nestedPaper}"/>`}${ground}`)}</g>`;
      // Blend › Multiply drops the Component's Paper, not its texture: the texture is drawn in the Component's inks, so it
      // multiplies with them (Oct 27, 2026 — Diego: a Component with a Lines Paper showed no lines in the Symbol)
      if (ground) groundMarkup = `<g transform="${tf}">${clipToCellShapes(!it.region && it.nestedItems.length && it.nestedItems[0].poly ? it.nestedItems.map(ni => ni.poly) : null, ground)}</g>`;
    }
    // An invisible hit-shape covering the cell's FULL boundary (not just
    // whatever the content happens to draw) — without this, clicking the
    // empty margin a Contain-fit shape leaves inside a non-square cell
    // hit nothing at all, since a plain <g> has no hit-test area of its
    // own in SVG. fill="transparent" (not "none") is what gives it one.
    const rawCell = (it.region && it.region.raw) || grid.cells[it.index];   // a spanning Component: its whole block
    let hit = '', cellPts = '';
    if (rawCell) {
      if (grid.cellShape === 'polygon') {
        const pts = rawCell.points.map(p => `${F.X(p[0]).toFixed(2)},${F.Y(p[1]).toFixed(2)}`).join(' ');
        hit = `<polygon points="${pts}" fill="transparent"/>`;
        cellPts = `<polygon points="${pts}"/>`;
      } else {
        const x = F.X(rawCell.x), y = F.Y(rawCell.y);
        hit = `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${rawCell.width.toFixed(2)}" height="${rawCell.height.toFixed(2)}" fill="transparent"/>`;
        cellPts = `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${rawCell.width.toFixed(2)}" height="${rawCell.height.toFixed(2)}"/>`;
      }
    } else if (it.free) {   // a free layer answers a click anywhere in its box (§3)
      const b = it.free;
      hit = `<rect x="${(-b.w / 2).toFixed(2)}" y="${(-b.h / 2).toFixed(2)}" width="${b.w.toFixed(2)}" height="${b.h.toFixed(2)}" fill="transparent" transform="translate(${b.cx.toFixed(2)},${b.cy.toFixed(2)}) rotate(${b.rotation})"/>`;
    }
    // "Clip to cell" (state.symbolClipEnabled, default off): each cell's
    // content can't bleed past its own real boundary — reuses the exact
    // same rect/polygon geometry as the invisible hit-shape above, just
    // referenced as a clipPath instead. Off restores the pre-feature
    // free-overflow behaviour (a deliberate bleed effect stays possible).
    let clipAttr = '';
    if ((cellClips(state.symbolCells[it.index]) || (it.region && it.region.cut)) && cellPts) {   // a cut block (Cells › Its grid size) always stops at its cells
      const o = bleedCellOutline(grid, rawCell, F, CLIP_REACH * bleedOf(it));
      const clipShape = o.poly ? `<polygon points="${o.poly.map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ')}"/>`
        : `<rect x="${o.x.toFixed(2)}" y="${o.y.toFixed(2)}" width="${o.w.toFixed(2)}" height="${o.h.toFixed(2)}"/>`;
      defs += `<clipPath id="clip-cell-${it.index}-${drawId}">${clipShape}</clipPath>`;
      clipAttr = ` clip-path="url(#clip-cell-${it.index}-${drawId})"`;
    }
    const c = (it.region && it.region.c) || centers[it.index];
    const own = (it.type === 'component' || it.type === 'seed') && lk;
    if (c && it.type !== 'missing') {
      const ox = F.bx + c.cx, oy = F.by + c.cy;
      const wrapK = k => m => `<g transform="translate(${ox.toFixed(2)},${oy.toFixed(2)}) scale(${k.kx.toFixed(5)},${k.ky.toFixed(5)}) translate(${(-ox).toFixed(2)},${(-oy).toFixed(2)})">${m}</g>`;
      const wrap = wrapK(cellBleed(c, bleedOf(it)));
      cellMarkup = wrap(cellMarkup);
      if (groundMarkup) groundMarkup = wrapK(cellBleed(c, symbolBleed(F)))(groundMarkup);
      // the papers painted under all ink always reach past the cell (Oct 26, 2026 — Diego: a 1 px line between every cell
      // with Clip to cell off): two papers that only touch leave an antialiased seam where the page shows through. A
      // paper is flat colour, so the overlap changes no drawing; the ink keeps its own size (bleed only with Clip to cell).
      if (paperMarkup) paperMarkup = own && lk.interleave ? wrap(paperMarkup) : wrapK(cellBleed(c, symbolBleed(F)))(paperMarkup);
      if (later) later = later.map(wrap);
    }
    if (own && lk.multiply) { paperMarkup = ''; cellMarkup = `<g style="mix-blend-mode:multiply">${groundMarkup}${cellMarkup}</g>`; }
    if (paperMarkup && own && lk.interleave) body += `<g${clipAttr}>${paperMarkup}</g>`;
    else if (paperMarkup) { if (afterTape || papersInBody) body += `<g${clipAttr}>${paperMarkup}</g>`; else papers += `<g${clipAttr}>${paperMarkup}</g>`; }   // over a Tape: on top of what it cut
    body += `<g data-cell-index="${it.index}"${clipAttr}>${hit}${cellMarkup}</g>`;
    if (later) later.forEach((m, j) => { (upper[j] = upper[j] || []).push(`<g${clipAttr}>${m}</g>`); });
  });
  body += upper.map(ms => ms.join('')).join('');   // the upper layers of every cell, pass by pass
  } finally { live.castPass = prevCast; }
  const meta = { tool: 'FVS-Symbol', cells: items.length, exportedAt: new Date().toISOString() };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${F.w}" height="${F.h}" viewBox="0 0 ${F.w} ${F.h}">`
    + `<metadata>${JSON.stringify(meta)}</metadata>` + (defs ? `<defs>${defs}</defs>` : '')
    + `<rect width="${F.w}" height="${F.h}" fill="${state.paperColor}"/>` + paperPatternSVG(F.w, F.h) + clipToMargin(papers + casts + body, drawId) + `</svg>`;
}
// Overflow › Keep margin (Oct 27, 2026): the cells cut at the margin line — the Paper still covers the whole canvas
const marginClip = () => state.symbolGrid && state.symbolGrid.grid && state.symbolGrid.grid.clipRect;
function clipToMargin(markup, id) {
  const c = marginClip();
  return c ? `<clipPath id="mclip-${id}"><rect x="${c.x.toFixed(2)}" y="${c.y.toFixed(2)}" width="${c.w.toFixed(2)}" height="${c.h.toFixed(2)}"/></clipPath><g clip-path="url(#mclip-${id})">${markup}</g>` : markup;
}
export function drawSymbolCanvas(ctx) {
  const c = marginClip();
  if (!c) { drawSymbolCanvasBody(ctx); return; }
  const F = symbolFrame(getSymbolGrid());
  ctx.clearRect(0, 0, F.w, F.h);
  ctx.save(); ctx.beginPath(); ctx.rect(c.x, c.y, c.w, c.h); ctx.clip(); drawSymbolCanvasBody(ctx); ctx.restore();
  // the margin: the Paper and its pattern under what is already drawn
  ctx.save(); ctx.globalCompositeOperation = 'destination-over'; paintPaperPatternCanvas(ctx, F.w, F.h); fillPaper(ctx, state.paperColor, 0, 0, F.w, F.h); ctx.restore();
}
function drawSymbolCanvasBody(ctx) {
  const grid = getSymbolGrid();
  const F = grid ? symbolFrame(grid) : { w: 0, h: 0, X: v => v, Y: v => v };
  ctx.clearRect(0, 0, F.w, F.h);
  fillPaper(ctx, state.paperColor, 0, 0, F.w, F.h);
  paintPaperPatternCanvas(ctx, F.w, F.h);
  if (!grid) return;
  const items = buildSymbolItems().filter(it => it && it.type !== 'tape'), ownOrder = items.some(it => it.z);   // Front / back: cell by cell; a Tape layer has no canvas twin — a Symbol with one is drawn from its SVG (symbolHasTape)
  const B0 = symbolBleed(F), bleedOf = it => (cellClips(state.symbolCells[it.index]) ? B0 : 0), centers = resolveGridCells(grid);   // see symbolSVGFromItems
  const look = symbolLook(grid), lookOf = it => cellLook(state.symbolCells[it.index], look);   // a cell's own Blend (Dec 2, 2026)
  // "Clip to cell" mirror of buildSymbolSVG()'s <clipPath> (the same bled outline)
  // and the same bled content, so preview/PNG and SVG export can't disagree.
  const enter = (it, d = bleedOf(it), noClip) => {   // d: how far past the cell it reaches — the papers under all ink always symbolBleed (see symbolSVGFromItems)
    const rawCell = (it.region && it.region.raw) || grid.cells[it.index];   // a spanning Component: its whole block
    const clipping = !noClip && (cellClips(state.symbolCells[it.index]) || (it.region && it.region.cut)) && rawCell;
    ctx.save();
    if (clipping) {
      const o = bleedCellOutline(grid, rawCell, F, CLIP_REACH * bleedOf(it));
      ctx.beginPath();
      if (o.poly) { o.poly.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]))); ctx.closePath(); }
      else ctx.rect(o.x, o.y, o.w, o.h);
      ctx.clip();
    }
    const c = (it.region && it.region.c) || centers[it.index];
    if (c && it.type !== 'missing') {
      const k = cellBleed(c, d), ox = F.bx + c.cx, oy = F.by + c.cy;
      ctx.translate(ox, oy); ctx.scale(k.kx, k.ky); ctx.translate(-ox, -oy);
    }
  };
  const nestedFrame = it => {
    ctx.translate(it.cx, it.cy);
    ctx.rotate(it.rotation * Math.PI / 180);
    ctx.scale(it.scaleX, it.scaleY);
    ctx.translate(-it.nestedW / 2, -it.nestedH / 2);
  };
  // pass 1 — every nested Component's paper (and a saved Element's own Paper), under all ink
  for (const it of items) {
    if (it.type === 'seed' && it.ownPaper) {
      if (lookOf(it) && !lookOf(it).shared) continue;   // Normal: painted under its own ink in pass 2; Multiply: no Paper
      enter(it, symbolBleed(F));
      ctx.translate(it.cx, it.cy); ctx.rotate(it.rotation * Math.PI / 180); ctx.scale(it.scaleX, it.scaleY); ctx.translate(-50, -50);
      if (it.cellShape && it.cellShape !== 'square') ctx.clip(latticeShapePath([{ poly: CELL_SHAPES[it.cellShape].poly }]));   // the Element's canvas is its cell
      fillPaper(ctx, it.ownPaper, 0, 0, 100, 100);
      withEntryInks(it.inks, () => withAppearance(it.ownAppearance, () => paintPaperPatternCanvas(ctx, 100, 100, true)));
      ctx.restore();
      continue;
    }
    if (it.type !== 'component' || (lookOf(it) && !lookOf(it).shared)) continue;   // Normal / Multiply overlap: the Paper is painted (or skipped) in pass 2
    enter(it, symbolBleed(F));
    nestedFrame(it);
    if (!it.region && it.nestedItems.length && it.nestedItems[0].poly) ctx.clip(latticeShapePath(it.nestedItems));   // a cell-shape Component: its canvas is the grid's outline
    if (!(!lookOf(it) && getElementAppearance().ground && String(it.nestedPaper).toLowerCase() === String(state.paperColor).toLowerCase())) fillPaper(ctx, it.nestedPaper, 0, 0, it.nestedW, it.nestedH);   // as the SVG: not over the Symbol's pattern
    withEntryInks(it.nestedColors, () => withAppearance(it.nestedAppearance, () => paintPaperPatternCanvas(ctx, it.nestedW, it.nestedH, true)));
    ctx.restore();
  }
  // Cast (Nov 22, 2026) — as the SVG: the casts on the Paper of every cell, then (pass 2) each cell's casts on the shapes
  // right before it; Cut at the cell clips to the shape's own cell, Spill over never clips
  const kinds = castKindsAll(), prevCast = live.castPass, onShapes = kinds ? kinds.filter(k => k.fall === 'shapes') : [];
  const castSeedCanvas = (g, it, k) => {
    live.castPass = k;
    g.save();
    g.translate(it.cx, it.cy); g.rotate(it.rotation * Math.PI / 180); g.scale(it.scaleX, it.scaleY); g.translate(-50, -50);
    if (k.edge === 'cell') { if (it.cellShape && it.cellShape !== 'square') g.clip(latticeShapePath([{ poly: CELL_SHAPES[it.cellShape].poly }])); else { g.beginPath(); g.rect(0, 0, 100, 100); g.clip(); } }
    const paint = () => { applyElementStretchCanvas(g); g.translate(it.geo.normTx * it.geo.normScale, it.geo.normTy * it.geo.normScale); g.scale(it.geo.normScale, it.geo.normScale); paintGeoCanvas(g, it.geo, new Path2D(it.geo.d), it.color); };
    withEntryInks(it.inks, () => it.cellAppearance ? withAppearance(it.cellAppearance, paint) : paint());
    g.restore();
  };
  // ctx in the nested Component's frame, its overrides set
  const castNestedCanvas = (g, it, ni, k, geo, pass, nBleed) => {
    live.castPass = k;
    const nhx = it.nestedW / 2, nhy = it.nestedH / 2;
    g.save();
    if (k.edge === 'cell') clipCellCanvas(g, ni, nhx, nhy);
    g.translate(nhx + ni.cx + (ni.dx || 0), nhy + ni.cy + (ni.dy || 0));
    g.rotate(ni.rotation * Math.PI / 180);
    const nfit = ni.cellSize / 100, nk = 1 + 2 * nBleed / Math.max(1e-6, ni.cellSize);
    g.scale((ni.flipH ? -1 : 1) * ni.scale * nfit * nk * (ni.kx || 1), (ni.flipV ? -1 : 1) * ni.scale * nfit * nk * (ni.ky || 1));
    g.translate(-50, -50);
    const niGeo = pass || (ni.content ? resolveItemGeo(ni, geo) : geo), keepApp = live.appearanceOverride;
    if (ni.content && ni.content.appearance) live.appearanceOverride = { ...DEFAULT_APPEARANCE, ...ni.content.appearance };
    applyElementStretchCanvas(g);
    g.translate(niGeo.normTx * niGeo.normScale, niGeo.normTy * niGeo.normScale);
    g.scale(niGeo.normScale, niGeo.normScale);
    paintGeoCanvas(g, niGeo, new Path2D(niGeo.d || ''), ni.color);
    live.appearanceOverride = keepApp;
    g.restore();
  };
  try {
  if (kinds) {
    for (const k of kinds.filter(q => q.fall === 'paper')) for (const it of items) {
      if (it.type !== 'seed' && it.type !== 'component') continue;
      enter(it, bleedOf(it), true);
      if (it.type === 'seed') castSeedCanvas(ctx, it, k);
      else {
        const geo = SEED_TYPES[it.nestedSeed.type].geometry(it.nestedSeed), nb = nestedBleed(it, bleedOf(it));
        const prevOverride = live.appearanceOverride, prevInks = live.inkPaletteOverride;
        live.appearanceOverride = { ...DEFAULT_APPEARANCE, ...(it.nestedAppearance || {}) };
        if (it.nestedColors && it.nestedColors.length) live.inkPaletteOverride = it.nestedColors;
        nestedFrame(it);
        for (const ni of it.nestedItems) if (!ni.empty) castNestedCanvas(ctx, it, ni, k, geo, null, nb);
        live.appearanceOverride = prevOverride; live.inkPaletteOverride = prevInks;
      }
      ctx.restore();
    }
    live.castPass = 'none';
  }
  // pass 2 — ink
  const laterCanvas = [];   // Components drawn layer by layer: their passes 1…, after every cell's first pass
  for (const it of items) {
    enter(it);
    if (it.type === 'missing') {
      const x = it.cx - it.cellW / 2, y = it.cy - it.cellH / 2;
      ctx.save();
      ctx.strokeStyle = MISSING_COMPONENT_COLOR;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x, y, it.cellW, it.cellH);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + it.cellW, y + it.cellH);
      ctx.moveTo(x + it.cellW, y); ctx.lineTo(x, y + it.cellH);
      ctx.stroke();
      ctx.restore();
    } else if (it.type === 'photo') {
      const plan = freePhotoPlan(it);
      if (plan) {
        ctx.save();
        ctx.translate(it.cx, it.cy); ctx.rotate(it.rotation * Math.PI / 180); ctx.scale(it.scaleX, it.scaleY); ctx.translate(-it.w / 2, -it.h / 2);
        paintPhotoCanvas(ctx, plan, it.w, it.h);
        ctx.restore();
      }
    } else if (it.type === 'seed') {
      if (lookOf(it) && lookOf(it).interleave && it.ownPaper) {   // Normal: this Element's own Paper right under its ink
        ctx.save();
        ctx.translate(it.cx, it.cy); ctx.rotate(it.rotation * Math.PI / 180); ctx.scale(it.scaleX, it.scaleY); ctx.translate(-50, -50);
        if (it.cellShape && it.cellShape !== 'square') ctx.clip(latticeShapePath([{ poly: CELL_SHAPES[it.cellShape].poly }]));
        fillPaper(ctx, it.ownPaper, 0, 0, 100, 100);
        withEntryInks(it.inks, () => withAppearance(it.ownAppearance, () => paintPaperPatternCanvas(ctx, 100, 100, true)));
        ctx.restore();
      }
      const paintSeed = g => {
        g.save();
        g.translate(it.cx, it.cy);
        g.rotate(it.rotation * Math.PI / 180);
        g.scale(it.scaleX, it.scaleY);
        g.translate(-50, -50);
        applyElementStretchCanvas(g);
        g.translate(it.geo.normTx * it.geo.normScale, it.geo.normTy * it.geo.normScale);
        g.scale(it.geo.normScale, it.geo.normScale);
        withEntryInks(it.inks, () => paintGeoCanvas(g, it.geo, new Path2D(it.geo.d), it.color));
        g.restore();
      };
      if (onShapes.length) { onShapes.forEach(k => castSeedCanvas(ctx, it, k)); live.castPass = 'none'; }
      inkLayer(ctx, lookOf(it) && lookOf(it).multiply, g => (it.cellAppearance ? withAppearance(it.cellAppearance, () => paintSeed(g)) : paintSeed(g)));
    } else {
      const geo = SEED_TYPES[it.nestedSeed.type].geometry(it.nestedSeed);
      const path = new Path2D(geo.d);
      const nhx = it.nestedW / 2, nhy = it.nestedH / 2;
      ctx.save();
      nestedFrame(it);
      if (lookOf(it) && lookOf(it).interleave) {   // this Component's Paper, right under its own ink: a later one covers it
        ctx.save();
        if (it.nestedItems.length && it.nestedItems[0].poly) ctx.clip(latticeShapePath(it.nestedItems));
        fillPaper(ctx, it.nestedPaper, 0, 0, it.nestedW, it.nestedH);
        withEntryInks(it.nestedColors, () => withAppearance(it.nestedAppearance, () => paintPaperPatternCanvas(ctx, it.nestedW, it.nestedH, true)));
        ctx.restore();
      }
      // Multiply: the Component's ink goes on its own layer first, then the layer multiplies onto the page — the
      // whole Component is one ink, as the SVG's mix-blend-mode group (its own pieces don't darken each other).
      const layer = lookOf(it) && lookOf(it).multiply ? offscreenCanvas(ctx.canvas.width, ctx.canvas.height) : null;
      const g = layer ? layer.getContext('2d') : ctx;
      if (layer) g.setTransform(ctx.getTransform());
      if (layer) {   // Multiply: the Component's Paper texture on its ink layer, under its ink (as the SVG)
        g.save();
        if (it.nestedItems.length && it.nestedItems[0].poly) g.clip(latticeShapePath(it.nestedItems));
        withEntryInks(it.nestedColors, () => withAppearance(it.nestedAppearance, () => paintPaperPatternCanvas(g, it.nestedW, it.nestedH, true)));
        g.restore();
      }
      const nBleed = nestedBleed(it, bleedOf(it));
      const prevOverride = live.appearanceOverride, prevInks = live.inkPaletteOverride;
      live.appearanceOverride = { ...DEFAULT_APPEARANCE, ...(it.nestedAppearance || {}) };
      if (it.nestedColors && it.nestedColors.length) live.inkPaletteOverride = it.nestedColors;
      // layer by layer across the Symbol (no Overlap look), as the SVG: pass 0 here, passes 1… after every cell (Oct 12, 2026)
      const passes = layerPasses(geo, it.nestedItems), across = passes && !lookOf(it) && !layer && !ownOrder;   // an own order: cell by cell (D2)
      if (across) laterCanvas.push({ it, passes });
      for (const pass of (passes && !across ? passes : [passes ? passes[0] : null])) for (const ni of it.nestedItems) {
        if (ni.empty) continue;
        if (onShapes.length) { onShapes.forEach(k => castNestedCanvas(g, it, ni, k, geo, pass, nBleed)); live.castPass = 'none'; }
        g.save();
        if (it.nestedBlend) g.globalCompositeOperation = 'multiply';   // the Component's own Blend → Multiply
        if (it.nestedClip) clipCellCanvas(g, ni, nhx, nhy);   // the saved Component's own Clip to cell
        g.translate(nhx + ni.cx + (ni.dx || 0), nhy + ni.cy + (ni.dy || 0));
        g.rotate(ni.rotation * Math.PI / 180);
        const nfit = ni.cellSize / 100, nk = 1 + 2 * nBleed / Math.max(1e-6, ni.cellSize);
        g.scale((ni.flipH ? -1 : 1) * ni.scale * nfit * nk * (ni.kx || 1), (ni.flipV ? -1 : 1) * ni.scale * nfit * nk * (ni.ky || 1));
        g.translate(-50, -50);
        const niGeo = pass || (ni.content ? resolveItemGeo(ni, geo) : geo), niPath = ni.content ? new Path2D(niGeo.d) : path, keepApp = live.appearanceOverride;
        if (ni.content && ni.content.appearance) live.appearanceOverride = { ...DEFAULT_APPEARANCE, ...ni.content.appearance };
        applyElementStretchCanvas(g);
        g.translate(niGeo.normTx * niGeo.normScale, niGeo.normTy * niGeo.normScale);
        g.scale(niGeo.normScale, niGeo.normScale);
        paintGeoCanvas(g, niGeo, niPath, ni.color);
        live.appearanceOverride = keepApp;
        g.restore();
      }
      if (layer) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(layer, 0, 0); ctx.restore(); }
      live.appearanceOverride = prevOverride; live.inkPaletteOverride = prevInks;
      ctx.restore();
    }
    ctx.restore();
  }
  // the upper layers of every Component cell, pass by pass
  const maxP = laterCanvas.reduce((m, x) => Math.max(m, x.passes.length), 0);
  for (let j = 1; j < maxP; j++) for (const { it, passes } of laterCanvas) {
    if (!passes[j]) continue;
    enter(it);
    ctx.save(); nestedFrame(it);
    const nhx = it.nestedW / 2, nhy = it.nestedH / 2, nBleed = nestedBleed(it, bleedOf(it));
    const prevOverride = live.appearanceOverride, prevInks = live.inkPaletteOverride;
    live.appearanceOverride = { ...DEFAULT_APPEARANCE, ...(it.nestedAppearance || {}) };
    if (it.nestedColors && it.nestedColors.length) live.inkPaletteOverride = it.nestedColors;
    for (const ni of it.nestedItems) {
      if (ni.empty) continue;
      ctx.save();
      if (it.nestedBlend) ctx.globalCompositeOperation = 'multiply';
      if (it.nestedClip) clipCellCanvas(ctx, ni, nhx, nhy);
      ctx.translate(nhx + ni.cx + (ni.dx || 0), nhy + ni.cy + (ni.dy || 0));
      ctx.rotate(ni.rotation * Math.PI / 180);
      const nfit = ni.cellSize / 100, nk = 1 + 2 * nBleed / Math.max(1e-6, ni.cellSize);
      ctx.scale((ni.flipH ? -1 : 1) * ni.scale * nfit * nk * (ni.kx || 1), (ni.flipV ? -1 : 1) * ni.scale * nfit * nk * (ni.ky || 1));
      ctx.translate(-50, -50);
      applyElementStretchCanvas(ctx);
      const pg = passes[j];
      ctx.translate(pg.normTx * pg.normScale, pg.normTy * pg.normScale);
      ctx.scale(pg.normScale, pg.normScale);
      paintGeoCanvas(ctx, pg, new Path2D(pg.d || ''), ni.color);
      ctx.restore();
    }
    live.appearanceOverride = prevOverride; live.inkPaletteOverride = prevInks;
    ctx.restore();
    ctx.restore();
  }
  } finally { live.castPass = prevCast; }
}
