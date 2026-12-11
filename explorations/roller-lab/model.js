/* Roller Lab — the model: roller catalogue (DATA), the skin mask, the pattern generators.
 * A local exploration (Dec 5, 2026), not linked, not shipped.
 *
 * The one idea: a roller's skin unrolls into a rectangle L (length, across the stroke) × C = π·D
 * (around, along the stroke). Everything here is drawn in that rectangle, AS IT PRINTS on the wall
 * ("print view"). The paper template is its mirror (a roller prints like a stamp).
 * Each cell holds one of two states: 0 remove (cut to the core) · 2 keep (full height, prints).
 * (1 was a half-deep "step"; removed Dec 6, 2026, Diego. An old saved 1 is read as remove.)
 */
(function () {
  'use strict';
  const O = window.Organica || (window.Organica = {});
  const TAU = Math.PI * 2;
  const RES = 2;                      // cells per mm (0.5 mm cells: finer than any foam cut)

  // ─── Rollers on the market ────────────────────────────────────────────────────────────────
  // Sizes from the Friess/Rota, Decorating Direct, Pintar and Flints catalogues (Dec 2026).
  // `approx` = a typical value; brands differ, so the page always asks for the measured size.
  // D = outer diameter, core = core diameter (foam wall = (D − core) / 2), L = length.
  const ROLLERS = [
    { id: 'mini-110', name: 'Mini foam roller 11 cm', kind: 'foam', D: 35, core: 15, L: 110, best: true,
      tool: 'Scalpel or snap-off cutter; hot knife for clean walls', it: 'rullino spugna 11 cm / ricambio rullo spugna fine',
      note: 'The test bed: cheap in 10-packs, 110 mm repeat, fits one A4 with room to spare. The foam in the reference photo.' },
    { id: 'mini-50', name: 'Mini foam roller 5 cm', kind: 'foam', D: 35, core: 15, L: 50,
      tool: 'Scalpel', it: 'rullino spugna 5 cm',
      note: 'Narrow lines, borders, single motifs. Three templates per sheet.' },
    { id: 'mini-160', name: 'Mini foam roller 16 cm', kind: 'foam', D: 35, core: 15, L: 160,
      tool: 'Scalpel, long blade', it: 'rullino spugna 16 cm',
      note: 'Same 110 mm repeat, a wider band.' },
    { id: 'budget-180', name: 'Budget foam roller 18 cm (7″)', kind: 'foam', D: 48, core: 22, L: 180, approx: true,
      tool: 'Scalpel; the soft foam also tears away by hand', it: 'rullo spugna 18 cm con manico',
      note: 'Sold with a handle, coarser foam: rougher, more "glitchy" edges. About 150 mm repeat.' },
    { id: 'sleeve-250', name: 'Wall foam sleeve 25 cm', kind: 'foam', D: 58, core: 44, L: 250, approx: true,
      tool: 'Hot knife or hot wire (thin wall: 7 mm)', it: 'rullo spugna 25 cm ricambio / manicotto',
      note: 'Mural scale. The template tiles over several A4 sheets.' },
    { id: 'brayer-100', name: 'Rubber lino brayer 10 cm', kind: 'rubber', D: 40, core: 28, L: 100, approx: true,
      tool: 'Lino gouges (V and U)', it: 'rullo inchiostrazione gomma / brayer linoleum',
      note: 'Hard rubber: crisp edges, fine detail, lasts. Best with thick paint or printing ink.' },
    { id: 'eva-40', name: 'DIY: 5 mm EVA on a Ø 40 PVC pipe', kind: 'eva', pipe: 40, t: 5, D: 50, core: 40, L: 200,
      tool: 'Scalpel on a flat sheet, then glue on the pipe', it: 'fogli EVA 5 mm / gomma crepla + tubo PVC 40',
      note: 'Any length, any diameter: pick the pipe for the repeat you want. Cut flat, which is the easiest cut of all.' },
    { id: 'eva-32', name: 'DIY: 3 mm EVA on a Ø 32 PVC pipe', kind: 'eva', pipe: 32, t: 3, D: 38, core: 32, L: 150,
      tool: 'Scalpel on a flat sheet', it: 'fogli EVA 3 mm + tubo PVC 32',
      note: 'Fits a 6 mm mini frame with two end caps. Small repeat, sharp.' },
  ];

  const SHOPS = [
    { kind: 'DIY stores (Italy / EU)', names: 'Leroy Merlin · Brico Center · OBI · Bricoman · Bricofer',
      buy: 'Mini foam rollers 5 / 11 / 16 cm and frames, 18 cm foam rollers, PVC pipe, end caps, hot-melt glue, snap-off cutters' },
    { kind: 'Decorating suppliers', names: 'Friess / Rota (via colorifici) · Anza · Decorating Direct (UK) · Flints (UK, theatre)',
      buy: 'Trade foam sleeves, superfine / structure foam, big diameters, bulk packs' },
    { kind: 'Art shops', names: 'Boesner · Gerstaecker · Jackson’s · Zecchi',
      buy: 'Rubber brayers (Speedball, Essdee), lino gouges, EVA and craft foam sheets, printing ink' },
    { kind: 'Street-art shops', names: 'Montana Cans · Molotow stores · local graffiti shops',
      buy: 'Rollers with extension poles, wall paint, acrylic markers to trace the template' },
    { kind: 'Online', names: 'Amazon and the stores above',
      buy: '10-packs of 11 cm mini foam (the cheapest way to fail and learn), EVA sheet packs, a foam hot knife' },
  ];

  const KIT = [
    'Snap-off cutter (9 mm) and a scalpel with spare blades',
    'Hot knife / foam cutter (optional: cleanest cuts in polyurethane foam; ventilate)',
    'Fine permanent marker (blue, like the reference) and masking tape',
    'Cutting mat, steel ruler, a dowel or broom handle to hold the sleeve while cutting',
    'Caliper or a strip of paper to measure the circumference',
    'Gloves and an FFP2 mask for hot cutting',
  ];

  // ─── Geometry ─────────────────────────────────────────────────────────────────────────────
  const circ = r => Math.PI * r.D;
  const foamWall = r => Math.max(1, (r.D - r.core) / 2);
  // How deep to cut. core = true (the default): all the foam between the bands comes off, down to the core, as in the
  // reference reels; nothing is left at the bottom of a cut to touch the wall when pressed. core = false: stop 1.5 mm
  // before the core (a floor of foam holds thin bands together, but prints as a grey halo under a heavy hand).
  const depths = (r, core = true) => {
    const wall = foamWall(r);
    return { wall, core, remove: Math.max(1, core ? Math.floor(wall * 2) / 2 : Math.round((wall - 1.5) * 2) / 2) };
  };
  const mod = (x, m) => ((x % m) + m) % m;
  const frac = x => x - Math.floor(x);
  // Seeded 1-D value noise in [-1, 1]: the same tremor as FVS's masking tape (fvs/js/engine/03-tape.js noiseOf).
  const _noise = new Map();
  function noiseOf(seed) {
    const key = seed | 0;
    if (_noise.has(key)) return _noise.get(key);
    let a = (key * 9973 + 7) | 0;
    const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const T = new Float32Array(512);
    for (let i = 0; i < 512; i++) T[i] = rnd() * 2 - 1;
    const fn = x => { const i = Math.floor(x), q = x - i, e = q * q * (3 - 2 * q), A = T[i & 511], B = T[(i + 1) & 511]; return A + (B - A) * e; };
    _noise.set(key, fn);
    return fn;
  }

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(i, j, s) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ─── Smooth outlines ──────────────────────────────────────────────────────────────────────
  // The skin is a grid of 0.5 mm cells. Traced cell by cell its outline is a staircase, and on a steep slant the
  // steps are uneven (3-1, 2-1…): smoothing that staircase left 60–90° notches in the middle of curves (Dec 9, 2026).
  // So the outline is not traced from the cells but drawn through them (outlines, below). dp = Douglas–Peucker.
  function dp(pts, tol) {
    if (pts.length < 3) return pts;
    const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let far = 0, at = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (d > far) { far = d; at = i; }
    }
    if (far <= tol) return [pts[0], pts[pts.length - 1]];
    const a = dp(pts.slice(0, at + 1), tol), b = dp(pts.slice(at), tol);
    return a.slice(0, -1).concat(b);
  }
  // Every outline of the cells that pass test(state), smooth, in cell units. flip mirrors across the length.
  // The cells' coverage (skin.f) gives the edge where a pattern made them; elsewhere the cells are blurred a little (a 7-tap binomial, sigma 1.2 cells = 0.6 mm: wrapping around the circumference,
  // since the skin is a loop, and held at the two ends), then marching squares draws the line where the blur crosses
  // one half. The edge falls between cells, so a curve or a slant comes out smooth instead of as a staircase; a square
  // corner rounds by about a cell (0.5 mm, about a blade's width); a line under 1 mm wide is lost (it is red anyway). A ring of empty nodes just outside the sheet
  // closes every loop on the border, so shapes that reach the seam or the ends keep their edge exactly there.
  // Douglas–Peucker (tol in cells) then drops the points a straight run does not need. Loops are open (no repeat).
  const K7 = [1, 6, 15, 20, 15, 6, 1].map(v => v / 64);
  function outlines(skin, test, flip, tol) {
    const { W, H, m } = skin;
    const a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = test(m[y * W + (flip ? W - 1 - x : x)]) ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {          // across the length: held at the ends
      let s = 0; for (let k = -3; k <= 3; k++) s += K7[k + 3] * a[y * W + Math.min(W - 1, Math.max(0, x + k))]; b[y * W + x] = s;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {          // around: wraps at the seam
      let s = 0; for (let k = -3; k <= 3; k++) s += K7[k + 3] * b[((y + k + H) % H) * W + x]; a[y * W + x] = s;
    }
    // Where the skin knows how much of each cell is foam (skin.f, from a pattern: see generate), that is the exact
    // edge, so it replaces the blur. Only while it still agrees with the cell (a brushed or cleaned cell does not):
    // a long gentle slant is a staircase of long runs that no blur this small can smooth, its coverage is not.
    const F0 = skin.f;
    if (F0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + (flip ? W - 1 - x : x), f = F0[i] / 255;
      if ((f >= 0.5) === (m[i] === 2)) a[y * W + x] = test(2) ? f : 1 - f;
    }
    // Coverage read straight from cell centres places an edge inside a cell a little off (up to a tenth of a cell,
    // changing along a curve: small notches). One more 3-tap pass ([1 2 1]) turns that into a smooth error; a
    // straight edge stays exactly where it was (the filter is symmetric).
    if (F0) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b[y * W + x] = (a[y * W + Math.max(0, x - 1)] + 2 * a[y * W + x] + a[y * W + Math.min(W - 1, x + 1)]) / 4;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = (b[((y + H - 1) % H) * W + x] + 2 * b[y * W + x] + b[((y + 1) % H) * W + x]) / 4;
    }
    // The node grid: an empty ring, the border (= the cell next to it), the cell centres, the border, an empty ring.
    const EPS = 1e-3, NX = W + 4, NY = H + 4;
    const nx = i => i === 0 ? -EPS : i === 1 ? 0 : i === NX - 2 ? W : i === NX - 1 ? W + EPS : i - 1.5;
    const ny = j => j === 0 ? -EPS : j === 1 ? 0 : j === NY - 2 ? H : j === NY - 1 ? H + EPS : j - 1.5;
    const val = (i, j) => {
      if (i === 0 || j === 0 || i === NX - 1 || j === NY - 1) return 0;
      return a[Math.min(H - 1, Math.max(0, j - 2)) * W + Math.min(W - 1, Math.max(0, i - 2))];
    };
    const F = new Float32Array(NX * NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) F[j * NX + i] = val(i, j);
    const f = (i, j) => F[j * NX + i];
    // the crossing on an edge, keyed so the two cells that share it find the same point
    const pt = new Map();
    const cross = (key, x0, y0, v0, x1, y1, v1) => {
      if (!pt.has(key)) { const t = (0.5 - v0) / (v1 - v0); pt.set(key, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); }
      return key;
    };
    const link = new Map(), add = (p, q) => { (link.get(p) || link.set(p, []).get(p)).push(q); (link.get(q) || link.set(q, []).get(q)).push(p); };
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const v = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], idx = (v[0] > 0.5) | (v[1] > 0.5) << 1 | (v[2] > 0.5) << 2 | (v[3] > 0.5) << 3;
      if (idx === 0 || idx === 15) continue;
      const X0 = nx(i), X1 = nx(i + 1), Y0 = ny(j), Y1 = ny(j + 1);
      const T = () => cross(`h${i},${j}`, X0, Y0, v[0], X1, Y0, v[1]), R = () => cross(`v${i + 1},${j}`, X1, Y0, v[1], X1, Y1, v[2]);
      const B = () => cross(`h${i},${j + 1}`, X0, Y1, v[3], X1, Y1, v[2]), L = () => cross(`v${i},${j}`, X0, Y0, v[0], X0, Y1, v[3]);
      const centre = (v[0] + v[1] + v[2] + v[3]) / 4 > 0.5;
      switch (idx) {
        case 1: case 14: add(L(), T()); break;
        case 2: case 13: add(T(), R()); break;
        case 4: case 11: add(R(), B()); break;
        case 8: case 7: add(B(), L()); break;
        case 3: case 12: add(L(), R()); break;
        case 6: case 9: add(T(), B()); break;
        case 5: if (centre) { add(L(), B()); add(T(), R()); } else { add(L(), T()); add(R(), B()); } break;   // saddles: the centre decides
        case 10: if (centre) { add(L(), T()); add(R(), B()); } else { add(L(), B()); add(T(), R()); } break;
      }
    }
    // walk the links into closed loops
    const seen = new Set(), out = [], snap = p => [p[0] < EPS ? 0 : p[0] > W - EPS ? W : p[0], p[1] < EPS ? 0 : p[1] > H - EPS ? H : p[1]];
    for (const start of link.keys()) {
      if (seen.has(start)) continue;
      const loop = []; let prev = null, cur = start;
      while (cur != null && !seen.has(cur)) {
        seen.add(cur); loop.push(snap(pt.get(cur)));
        const nb = link.get(cur), next = nb[0] !== prev ? nb[0] : nb[1];
        prev = cur; cur = next;
      }
      if (loop.length < 3) continue;
      // simplify between the two farthest-apart points (a closed loop has no ends of its own)
      let k = 0, far = 0;
      for (let i = 1; i < loop.length; i++) { const d = (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2; if (d > far) { far = d; k = i; } }
      const tl = tol == null ? 0.03 : tol, s1 = dp(loop.slice(0, k + 1), tl), s2 = dp(loop.slice(k).concat([loop[0]]), tl);
      const s = s1.slice(0, -1).concat(s2.slice(0, -1));
      if (s.length >= 3) out.push(s);
    }
    return out;
  }

  // ─── The skin ─────────────────────────────────────────────────────────────────────────────
  // W cells across L, H cells around C; cell size is L/W × C/H so the wrap is exact.
  function makeSkin(roller) {
    const L = roller.L, C = circ(roller);
    const W = Math.max(8, Math.round(L * RES)), H = Math.max(8, Math.round(C * RES));
    return { L, C, W, H, cu: L / W, cv: C / H, m: new Uint8Array(W * H).fill(2) };
  }
  // Resample a skin onto a new roller (nearest cell): the design keeps its proportions.
  function resample(skin, roller) {
    const n = makeSkin(roller);
    for (let y = 0; y < n.H; y++) {
      const sy = Math.min(skin.H - 1, Math.floor(y / n.H * skin.H));
      for (let x = 0; x < n.W; x++) n.m[y * n.W + x] = skin.m[sy * skin.W + Math.min(skin.W - 1, Math.floor(x / n.W * skin.W))];
    }
    return n;
  }
  const cloneSkin = s => Object.assign({}, s, { m: s.m.slice(), f: s.f ? s.f.slice() : null });
  // A skin's coverage, or one read from its cells (all or nothing) when it has none.
  const coverOf = s => s.f || Uint8Array.from(s.m, v => v === 2 ? 255 : 0);

  // Combine a generated mask into the skin.
  // The coverage follows: replace takes the pattern's, add the larger, cut away what the pattern covers.
  function combine(skin, g, mode) {
    const m = skin.m, gf = g.f || Uint8Array.from(g, v => v === 2 ? 255 : 0), f = mode === 'replace' ? null : coverOf(skin);
    for (let i = 0; i < m.length; i++) {
      const v = g[i];
      if (mode === 'replace') m[i] = v;
      else if (mode === 'add') { m[i] = Math.max(m[i], v); f[i] = Math.max(f[i], gf[i]); }
      else if (mode === 'cut') { if (v === 2) m[i] = 0; f[i] = Math.min(f[i], 255 - gf[i]); }
    }
    skin.f = mode === 'replace' ? gf.slice() : f;
  }

  // Grow (+) or shrink (−) the printing area by r mm. Wraps around C, not across L.
  function growShrink(skin, mm) {
    const { W, H, m } = skin;
    const rx = Math.round(Math.abs(mm) / skin.cu), ry = Math.round(Math.abs(mm) / skin.cv);
    if (!rx && !ry) return;
    const grow = mm > 0, out = new Uint8Array(m.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = m[y * W + x];
      for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
        if (rx && ry && (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
        const xx = x + dx; if (xx < 0 || xx >= W) continue;
        const v = m[mod(y + dy, H) * W + xx];
        best = grow ? Math.max(best, v) : Math.min(best, v);
      }
      out[y * W + x] = best;
    }
    skin.m.set(out);
  }

  // Printing islands smaller than minMm² (foam cannot hold them: they tear off or fold).
  // Straight rings: every row around the roller is the same, so the design is a set of bands across the length.
  // They are cut by spinning the roller against a still blade, no template wrap needed. Returns the bands as
  // [from, to] in mm from edge A (Design's left edge, u = 0), or null. A few odd cells (brush noise) are tolerated.
  function ringsOf(skin) {
    const { W, H, m } = skin;
    let diff = 0;
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if ((m[y * W + x] === 2) !== (m[x] === 2)) diff++;
    if (diff > W * H * 0.002) return null;
    const bands = [];
    for (let x = 0; x < W;) {
      if (m[x] !== 2) { x++; continue; }
      const a = x; while (x < W && m[x] === 2) x++;
      bands.push([+(a * skin.cu).toFixed(1), +(x * skin.cu).toFixed(1)]);
    }
    return bands.length ? bands : null;
  }

  // Gaps across the length against the bands beside them, row by row around the roller. Pressed, soft foam spreads
  // sideways into a gap by a share of its own width, so a gap narrower than 1.5 × the narrower band next to it fills
  // up (the test print: 11 mm bands, 11 mm gaps). The reference reels leave 2–3 × the band. Returns the share of rows
  // with such a gap and the tightest ratio found.
  function gapCheck(skin) {
    const { W, H, m } = skin, minRun = Math.max(2, Math.round(1 / skin.cu));
    let tight = 0, rowsWithGaps = 0, worst = Infinity;
    for (let y = 0; y < H; y++) {
      const runs = [];                       // [keep?, length] across the row
      for (let x = 0; x < W;) { const k = m[y * W + x] === 2, a = x; while (x < W && (m[y * W + x] === 2) === k) x++; runs.push([k, x - a]); }
      let any = false, bad = false;
      for (let i = 1; i < runs.length - 1; i++) {
        const [k, g] = runs[i];
        if (k || !runs[i - 1][0] || !runs[i + 1][0]) continue;
        const band = Math.min(runs[i - 1][1], runs[i + 1][1]);
        if (band < minRun) continue;
        any = true;
        const r = g / band; worst = Math.min(worst, r);
        if (r < 1.5) bad = true;
      }
      if (any) rowsWithGaps++;
      if (bad) tight++;
    }
    return { tightPct: rowsWithGaps ? tight / H * 100 : 0, worst: isFinite(worst) ? worst : null };
  }

  // The stencil: the shapes that print are cut out of the paper (coloured through, then the paper comes off), so
  // the paper that stays must be one piece. A strip of paper (pad mm) is added beyond both ends of the roller, so
  // every band that runs across the length hangs from it; any piece of paper still apart from the rest (the strip
  // between two rings, a hole inside a shape) gets bridges: bands of paper bw mm wide across the shape next to it,
  // one every `every` mm around, until the paper is one piece. Returns a skin pad mm longer on each side (L + 2 pad), its own mask, no coverage.
  function stencilSkin(skin, pad = 12, every = 40, bw = 2.5) {
    const P = Math.round(pad / skin.cu), W = skin.W + 2 * P, H = skin.H, m = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) m.set(skin.m.subarray(y * skin.W, (y + 1) * skin.W), y * W + P);
    const half = Math.max(1, Math.round(bw / skin.cv / 2)), step = Math.max(half * 4, Math.round(every / skin.cv));
    const lab = new Int32Array(W * H), q = new Int32Array(W * H);
    let bridges = 0;
    for (let pass = 0; pass < 400; pass++) {
      // label the paper (no wrap around: the two edges of the seam are separate edges of paper)
      lab.fill(0);
      let n = 0;
      const info = [];
      for (let s0 = 0; s0 < W * H; s0++) {
        if (m[s0] === 2 || lab[s0]) continue;
        n++; let qh = 0, qt = 0, y0 = H, y1 = -1; q[qt++] = s0; lab[s0] = n;
        while (qh < qt) {
          const i = q[qh++], x = i % W, y = (i - x) / W;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
          const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
          for (const j of nb) if (j >= 0 && m[j] !== 2 && !lab[j]) { lab[j] = n; q[qt++] = j; }
        }
        info[n] = { y0, y1 };
      }
      // the piece that holds the strip at end B (the first column) is the stencil; every other piece is loose,
      // the strip at end A included when bands cut it off
      const main = lab[0];
      let island = -1;
      for (let k = 1; k <= n; k++) if (k !== main) { island = k; break; }
      if (island < 0) break;
      // bridges for this loose piece: rows from its middle, one every `step` rows over its height, each carved
      // towards end B from the piece's first cell in that row until it meets paper of another piece (they merge)
      const I = info[island], rows = [];
      const mid = Math.round((I.y0 + I.y1) / 2);
      for (let r = mid; r >= I.y0; r -= step) rows.push(r);
      for (let r = mid + step; r <= I.y1; r += step) rows.push(r);
      for (const r of rows) {
        let xs = -1;
        for (let x = 0; x < W; x++) if (lab[r * W + x] === island) { xs = x; break; }
        if (xs <= 0) continue;
        for (let x = xs - 1; x >= 0; x--) {
          const l = lab[r * W + x];
          if (m[r * W + x] !== 2 && l !== island) break;
          for (let y = Math.max(0, r - half); y <= Math.min(H - 1, r + half); y++) if (m[y * W + x] === 2) m[y * W + x] = 0;
        }
        bridges++;
      }
    }
    return { L: skin.L + 2 * P * skin.cu, C: skin.C, W, H, cu: skin.cu, cv: skin.cv, m, f: null, pad: P * skin.cu, bridges };
  }

  function checks(skin, minMm2) {
    const { W, H, m } = skin, seen = new Int32Array(W * H), cellA = skin.cu * skin.cv;
    const small = [];
    let keep = 0, comp = 0;
    const q = new Int32Array(W * H);
    for (let i = 0; i < m.length; i++) if (m[i] === 2) keep++;
    for (let s = 0; s < m.length; s++) {
      if (!m[s] || seen[s]) continue;
      comp++;
      let qh = 0, qt = 0; q[qt++] = s; seen[s] = comp;
      while (qh < qt) {
        const i = q[qh++], x = i % W, y = (i - x) / W;
        const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, mod(y - 1, H) * W + x, mod(y + 1, H) * W + x];
        for (const j of nb) if (j >= 0 && m[j] && !seen[j]) { seen[j] = comp; q[qt++] = j; }
      }
      if (qt * cellA < minMm2) for (let k = 0; k < qt; k++) small.push(q[k]);
    }
    const n = m.length;
    // Seam: how different the first and the last row are (0 = continuous).
    let seamDiff = 0;
    for (let x = 0; x < W; x++) if ((m[x] > 0) !== (m[(H - 1) * W + x] > 0)) seamDiff++;
    return { keepPct: keep / n * 100, islands: comp, small, seamPct: seamDiff / W * 100, gaps: gapCheck(skin), rings: ringsOf(skin) };
  }

  // ─── Generators ───────────────────────────────────────────────────────────────────────────
  // Each one is either sample(u, v, p, ctx) → state (seamless when it is periodic in v over C),
  // or raster(skin, p) → Promise<Uint8Array>. u ∈ [0, L) across, v ∈ [0, C) around, in mm.
  const R = (k, label, min, max, def, step) => ({ k, label, type: 'range', min, max, def, step: step || 1 });
  const SEL = (k, label, options, def) => ({ k, label, type: 'select', options, def });
  const CHK = (k, label, def) => ({ k, label, type: 'check', def });
  const TXT = (k, label, def) => ({ k, label, type: 'text', def });

  // ─── Lines: Stripes and Zigzag share one engine ──────────────────────────────────────────
  // One wave shape with a Sharpness from 0 to 1: 0 a sine, 0.5 a triangle (zigzag, straight legs, sharp peaks),
  // 1 a square: a trapezoid whose short ramps (SQ_RAMP of the period at each edge) keep the jumps cuttable (a true
  // jump would have no width). Between them it blends. Value in −1..1, slope per radian, and the steepest slope.
  const SQ_RAMP = 0.08, SQ_K = 1 / (2 * SQ_RAMP);
  const tri = f => f < 0.25 ? 4 * f : f < 0.75 ? 2 - 4 * f : 4 * f - 4;
  const triD = f => (f < 0.25 || f >= 0.75 ? 4 : -4) / TAU;
  function waveOf(sh) {
    if (sh <= 0.5) {
      const a = 2 * sh;
      return { at: ph => (1 - a) * Math.sin(ph) + a * tri(frac(ph / TAU)), d: ph => (1 - a) * Math.cos(ph) + a * triD(frac(ph / TAU)), maxD: (1 - a) + a * 4 / TAU };
    }
    const K = 1 + (SQ_K - 1) * (2 * sh - 1);
    return {
      at: ph => Math.max(-1, Math.min(1, K * tri(frac(ph / TAU)))),
      d: ph => { const f = frac(ph / TAU); return Math.abs(K * tri(f)) < 1 ? K * triD(f) : 0; },
      maxD: K * 4 / TAU,
    };
  }
  // Earlier saves named the shape: the Sharpness that draws it.
  const SHAPE_SHARP = { wave: 0, zigzag: 50, square: 100 };

  function linesGen(label, hint, params) {
    return {
      label, hint, params,
      prep: (p, g) => {
        const vert = p.dir !== 'horizontal', n = p.count;
        const tan = Math.tan(p.angle * Math.PI / 180);
        // along a vertical line everything that repeats (the wave, the second wave, the dashes, the swell) runs around
        // C: a whole number of repeats per turn, so it closes at the seam. Along a horizontal line it runs across L (no
        // wrap) and the line index wraps every n: the phase step is snapped to whole cycles over n lines for the same reason.
        const per = len => vert ? g.C / Math.max(1, Math.round(g.C / Math.max(0.5, len))) : Math.max(0.5, len);
        const s = vert ? g.L / n : g.C / n;
        const cyc = vert ? Math.max(1, Math.round(g.C / p.period)) : 0;
        const dr = vert ? p.phase / 100 * TAU : TAU * Math.round(p.phase / 100 * n) / n;
        // radians of wave per mm along the line, for the wave and the second wave; the swell's
        const k = vert ? cyc * TAU / g.C : TAU / Math.max(4, p.period);
        const k2 = TAU / per(p.period2), ks = TAU / per(p.swellP);
        // dashes: one dash + one break, a whole number per turn on a vertical line (the ratio kept)
        const dP = p.dash > 0 ? per(p.dash + p.brk) : 0, dOn = p.dash > 0 ? dP * p.dash / (p.dash + p.brk) : 0;
        // the lines in mm: width, pitch (centre to centre), the centre of line 0. Even (Gap 0): the n slots fill the
        // length (or the turn) exactly and the pattern tiles. With a Gap: a centred group of n lines, nothing outside it.
        const lw = p.wmm, group = vert && p.gap > 0;
        const pitch = group ? lw + p.gap : s, first = group ? g.L / 2 - (n - 1) * pitch / 2 : s / 2;
        const twist = vert && !group ? Math.round(tan * g.C * n / g.L) : 0;
        const W = waveOf(Math.max(0, Math.min(100, p.sharp)) / 100);
        const wr = p.wramp / 100, ar = p.aramp / 100, vv = p.vary / 100, sw = p.swell / 100;
        // the most any line can reach (for the search) and its steepest slope (for the width test)
        const ampMax = p.amp * (1 + Math.abs(ar)) * (1 + vv / 2);
        const maxS = ampMax * W.maxD * k + p.amp2 * k2;
        const halfMax = lw / 2 * (1 + Math.abs(wr)) * (1 + vv / 2) * (1 + sw);
        const reachMm = ampMax + p.amp2 + p.irreg * 1.4 + halfMax * Math.sqrt(1 + maxS * maxS);
        // the nearest-point search along a line: within halfMax of the point, in steps of at most 0.5 mm (a ternary search refines it)
        const nScan = Math.max(2, Math.ceil(halfMax / 0.5)), scanStep = halfMax / nScan, slopeK = Math.sqrt(1 + (maxS + 0.15 * p.irreg) ** 2);   // the tremor's own slope, generously
        return { vert, n, s, tan, cyc, dr, k, k2, ks, dP, dOn, W, nz: noiseOf(p.seed), twist, lw, pitch, first, group, wr, ar, vv, sw, reachMm, halfMax, nScan, scanStep, slopeK, maxS };
      },
      sample(u, v, p, c, g) {
        const { n, nz, pitch, first, W } = c;
        // the coordinate across the lines (x) and along them (t)
        let x, t;
        if (c.vert) { x = u + c.twist * v * pitch / g.C; t = v; }
        else { x = v + u * c.tan; t = u; }
        // line k: what does not change along it (its place in the set, its Variation), then at any point tt along it
        // its offset across and its half width
        const lineOf = k => {
          const km = c.vert ? k : ((k % n) + n) % n;
          // where it sits in the set, 0 the first line … 1 the last (Width ramp, Amplitude ramp)
          const q = n > 1 ? Math.max(0, Math.min(1, km / (n - 1))) : 0.5;
          // Variation: each line its own width, swing and phase, from the Seed
          const r1 = hash2(km, 11, p.seed) - 0.5, r2 = hash2(km, 23, p.seed) - 0.5, r3 = hash2(km, 37, p.seed) - 0.5;
          const wf = Math.max(0.05, (1 + c.wr * (2 * q - 1)) * (1 + c.vv * r1));
          const af = Math.max(0, (1 + c.ar * (2 * q - 1)) * (1 + c.vv * r2));
          return { k, km, af, ph0: km * c.dr + c.vv * r3 * TAU, hw: c.lw / 2 * wf, centre: first + k * pitch };
        };
        const offAt = (L, tt) => {
          let o = 0;
          if (p.amp) o += p.amp * L.af * W.at(c.k * tt + L.ph0);
          if (p.amp2) o += p.amp2 * Math.sin(c.k2 * tt + L.ph0);
          if (p.irreg) {
            if (c.vert) { const th = TAU * tt / g.C, r = g.C * 0.06 / TAU; o += p.irreg * 0.7 * (nz(L.k * 7.31 + r * Math.cos(th)) + nz(L.k * 3.1 + 40 + r * Math.sin(th))); }
            else o += p.irreg * nz(tt * 0.06 + L.km * 7.31);
          }
          return o;
        };
        const halfAt = (L, tt) => c.sw ? L.hw * (1 + c.sw * Math.sin(c.ks * tt + L.ph0)) : L.hw;
        // How far the point is outside line L: the true distance to its centre line, less the half width there
        // (negative inside). The line is a round brush dragged along its centre, so a curve tighter than the line is
        // wide fills in round instead of folding into spikes, and the width is square to the line everywhere.
        // The nearest point is within halfMax along the line: a coarse pass, then a ternary search around the best.
        const edgeOf = L => {
          const f = tt => Math.hypot(x - L.centre - offAt(L, tt), t - tt) - halfAt(L, tt);
          const N = c.nScan, st = c.scanStep;
          let bj = 0, bf = Infinity;
          for (let j = -N; j <= N; j++) { const v2 = f(t + j * st); if (v2 < bf) { bf = v2; bj = j; } }
          let a = t + (bj - 1) * st, b = t + (bj + 1) * st;
          for (let i = 0; i < 8; i++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (f(m1) < f(m2)) b = m2; else a = m1; }
          const tb = (a + b) / 2, fb = Math.min(bf, f(tb));
          return [fb, fb === bf ? t + bj * st : tb];
        };
        const k0 = Math.round((x - first) / pitch), reach = Math.ceil(c.reachMm / pitch) + 1;
        for (let k = k0 - reach; k <= k0 + reach; k++) {
          if (c.group && (k < 0 || k >= n)) continue;
          const L = lineOf(k), d0 = Math.abs(x - L.centre - offAt(L, t));
          // fast answers: too far from this line to touch it (its slope is at most maxS) …
          if (d0 / c.slopeK >= c.halfMax) continue;
          // … or plainly inside a solid line
          if (!c.dP && !(p.hollow > 0) && d0 < halfAt(L, t)) return 2;
          // Edges parallel (the default): both edges are the same wave, shifted by the width across the roller, as a
          // ring cut by a blade that follows the wave. Edges round: a round brush along the centre line (the width
          // square to the line; a wave tighter than the line is wide gets round outer edges and V-shaped inner ones).
          const [s, tb] = p.edge === 'round' ? edgeOf(L) : [d0 - halfAt(L, t), t];
          if (s >= 0) continue;
          // Hollow: only a band Hollow mm wide inside the line's edge is kept
          if (p.hollow > 0 && s < -p.hollow) continue;
          // Dashes: on for dOn of every dP along the line (at the nearest point of the centre line, so the ends are
          // round); Phase staggers them from one line to the next
          if (c.dP && mod(tb + L.km * c.dP * p.phase / 100, c.dP) >= c.dOn) continue;
          return 2;
        }
        return 0;
      },
    };
  }
  const HEAD = (k, label) => ({ k, label, type: 'head', def: 0 });
  const LINE_PARAMS = (amp, sharp) => [
    HEAD('_line', 'Lines'),
    SEL('dir', 'Direction', ['vertical', 'horizontal'], 'vertical'), R('count', 'Count', 1, 24, 5), R('gap', 'Gap mm', 0, 60, 0, 0.5), R('angle', 'Angle °', -70, 70, 0),
    R('wmm', 'Width mm', 0.5, 60, 11, 0.5),
    HEAD('_wave', 'Wave'),
    SEL('edge', 'Edges', ['parallel', 'round'], 'parallel'),
    R('sharp', 'Sharpness', 0, 100, sharp), R('amp', 'Amplitude mm', 0, 20, amp, 0.5), R('period', 'Period mm', 4, 100, 30), R('phase', 'Phase %', -50, 50, 0),
    R('amp2', 'Second wave mm', 0, 10, 0, 0.25), R('period2', 'Second period mm', 2, 60, 8, 0.5),
    HEAD('_along', 'Along each line'),
    R('dash', 'Dash mm', 0, 100, 0, 0.5), R('brk', 'Break mm', 1, 60, 6, 0.5), R('swell', 'Swell %', 0, 90, 0), R('swellP', 'Swell period mm', 4, 200, 40),
    HEAD('_across', 'Across the lines'),
    R('wramp', 'Width ramp %', -100, 100, 0), R('aramp', 'Amplitude ramp %', -100, 100, 0), R('vary', 'Variation %', 0, 100, 0), R('hollow', 'Hollow mm', 0, 10, 0, 0.25),
    HEAD('_hand', 'By hand'),
    R('irreg', 'Irregularity mm', 0, 10, 0, 0.25), R('seed', 'Seed', 0, 99, 0)];
  const LINES_HINT = 'Count is across the length, or per turn. Width is each line in mm. Gap sets the clear space between vertical lines: the lines stay a centred group; 0 spreads them over the whole length (and only then does Angle twist them). Wave: Edges parallel keeps both edges of a line the same wave, the Width measured across the roller, as a blade cuts it; Edges round drags a round brush along the line, the Width square to it everywhere (better for square waves; a wave tighter than the line is wide gets round bulges and V notches). Sharpness goes from round (0) to zigzag (50) to square (100); Amplitude is how far each line swings, Period one wave, Phase how much the wave moves on from one line to the next; a Second wave rides on the first. Along each line: Dash and Break cut it into dashes (0 = a whole line; Phase staggers them), Swell makes it thicker and thinner. Across the lines: the ramps grow the width or the swing from the first line to the last (negative: the other way), Variation gives every line its own width, swing and phase, Hollow keeps only each line’s two edges. Everything that repeats around the roller is rounded to a whole number per turn, so it meets itself at the seam.';

  const GENS = {
    stripes: linesGen('Stripes',
      'Vertical stripes run with the roll (rings on the roller); horizontal ones cross it. ' + LINES_HINT,
      LINE_PARAMS(0, 0)),
    glitch: {
      label: 'Glitch bands',
      hint: 'The reference roller: bands across the length, each keeping one arc of the circumference.',
      params: [HEAD('_bands', 'Bands'), R('bands', 'Bands', 2, 8, 3), R('seed', 'Seed', 1, 999, 7),
        HEAD('_arcs', 'Arcs'), R('arc', 'Kept arc %', 10, 90, 45), R('twist', 'Twist °', -60, 60, 0)],
      prep(p, g) {
        const r = rng(p.seed), n = p.bands, ws = [];
        let tot = 0;
        for (let i = 0; i < n; i++) { const w = 0.6 + r(); ws.push(w); tot += w; }
        let acc = 0;
        return { tan: Math.tan(p.twist * Math.PI / 180), bands: ws.map(w => {
          const b = { u0: acc / tot * g.L, u1: (acc + w) / tot * g.L, a: r() * g.C, w: p.arc / 100 * g.C * (0.7 + 0.6 * r()) };
          acc += w; return b;
        }) };
      },
      sample(u, v, p, c, g) {
        let b = c.bands[c.bands.length - 1];
        for (const bb of c.bands) if (u < bb.u1) { b = bb; break; }
        const t = mod(v - b.a - u * c.tan, g.C);
        return t < b.w ? 2 : 0;
      },
    },
    zigzag: linesGen('Zigzag',
      'Stripes that swing: they start as a zigzag (Sharpness 50). ' + LINES_HINT,
      LINE_PARAMS(6, 50)),
    dots: {
      label: 'Dots and tiles',
      hint: 'A grid of marks. Rows are per turn; staggered rows need an even count (it is rounded up).',
      params: [HEAD('_grid', 'Grid'), R('rows', 'Rows per turn', 1, 16, 4), R('cols', 'Columns', 1, 16, 4), CHK('stagger', 'Stagger rows', true),
        HEAD('_mark', 'Mark'), SEL('shape', 'Mark', ['circle', 'square', 'diamond', 'ring', 'cross'], 'circle'), R('size', 'Size %', 10, 100, 70)],
      prep(p) { return { rows: p.stagger && p.rows % 2 ? p.rows + 1 : p.rows }; },
      sample(u, v, p, c, g) {
        const h = g.C / c.rows, w = g.L / p.cols, i = Math.floor(v / h);
        const off = p.stagger && i % 2 ? w / 2 : 0, j = Math.floor((u + off) / w);
        const dx = u + off - (j + 0.5) * w, dy = v - (i + 0.5) * h, R0 = p.size / 100 * Math.min(w, h) / 2;
        const f = r => {
          if (p.shape === 'square') return Math.max(Math.abs(dx), Math.abs(dy)) < r;
          if (p.shape === 'diamond') return Math.abs(dx) + Math.abs(dy) < r * 1.25;
          if (p.shape === 'ring') return Math.abs(Math.hypot(dx, dy) - r * 0.72) < r * 0.28;
          if (p.shape === 'cross') return (Math.abs(dx) < r * 0.3 && Math.abs(dy) < r) || (Math.abs(dy) < r * 0.3 && Math.abs(dx) < r);
          return Math.hypot(dx, dy) < r;
        };
        return f(R0) ? 2 : 0;
      },
    },
    checker: {
      label: 'Checker',
      hint: 'Alternating blocks: one kept, one cut away.',
      params: [HEAD('_grid', 'Grid'), R('rows', 'Rows per turn', 1, 16, 4), R('cols', 'Columns', 1, 16, 4)],
      sample(u, v, p, c, g) {
        const on = (Math.floor(u / (g.L / p.cols)) + Math.floor(v / (g.C / p.rows))) % 2 === 0;
        return on ? 2 : 0;
      },
    },
    truchet: {
      label: 'Truchet arcs',
      hint: 'Quarter arcs in square cells, each turned by the seed: rolls into endless meanders.',
      params: [HEAD('_grid', 'Grid'), R('n', 'Cells per turn', 1, 12, 4), R('seed', 'Seed', 1, 999, 3),
        HEAD('_line', 'Line'), R('w', 'Line width %', 10, 80, 35), CHK('fill', 'Fill the lobes', false)],
      prep(p, g) { const s = g.C / p.n; return { s, cols: Math.max(1, Math.round(g.L / s)) }; },
      sample(u, v, p, c, g) {
        const cw = g.L / c.cols, i = Math.floor(v / c.s), j = Math.floor(u / cw);
        let x = (u - j * cw) / cw; const y = (v - i * c.s) / c.s;
        if (hash2(mod(i, p.n), j, p.seed) < 0.5) x = 1 - x;
        const d1 = Math.hypot(x, y), d2 = Math.hypot(1 - x, 1 - y);
        if (p.fill) return (d1 < 0.5 || d2 < 0.5) ? 2 : 0;
        const bw = p.w / 200;
        return (Math.abs(d1 - 0.5) < bw || Math.abs(d2 - 0.5) < bw) ? 2 : 0;
      },
    },
    noise: {
      label: 'Noise bands',
      hint: 'Organic blotches sampled on the cylinder itself, so the wrap is seamless. Keep level sets how much prints.',
      params: [HEAD('_field', 'Field'), R('scale', 'Scale mm', 4, 80, 22), R('seed', 'Seed', 1, 999, 5),
        HEAD('_look', 'Look'), SEL('mode', 'Look', ['blobs', 'contour lines', 'ridges'], 'blobs'), R('level', 'Keep level', -60, 60, 10)],
      sample(u, v, p, c, g) {
        const th = v / g.C * TAU, Rr = g.C / TAU, s = p.scale;
        const x = u / s + p.seed * 7.13, y = Rr * Math.cos(th) / s, z = Rr * Math.sin(th) / s;
        let n = O.noise && O.noise.simplex3 ? O.noise.simplex3(x, y, z) * 0.7 + O.noise.simplex3(x * 2.1, y * 2.1, z * 2.1) * 0.3
          : Math.sin(x * 1.7 + y) * Math.cos(z * 1.3 - x) * 0.8;
        n *= 100;
        if (p.mode === 'contour lines') { const f = frac(n / 25); return Math.abs(f - 0.5) < 0.17 ? 2 : 0; }
        if (p.mode === 'ridges') n = 60 - Math.abs(n) * 2;
        return n > p.level ? 2 : 0;
      },
    },
    text: {
      label: 'Lettering',
      hint: 'Words around the roller. Shown as they print: the template is mirrored for you.',
      params: [HEAD('_text', 'Text'), TXT('text', 'Text', 'ORGANICA'),
        HEAD('_layout', 'Layout'), R('rows', 'Lines per turn', 1, 8, 2), R('size', 'Size %', 30, 100, 80), CHK('stagger', 'Offset lines', true)],
      raster(skin, p) {
        const font = (getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif').trim();
        return rasterGrid(skin, p.rows, 1, (ctx, w, h, i) => {
          ctx.font = '700 100px ' + font;
          const tw = ctx.measureText(p.text || ' ').width || 1;
          const sc = Math.min(w * (p.stagger ? 0.76 : 0.96) / tw, h * p.size / 100 / 72);
          ctx.translate(w / 2 + (p.stagger ? (i % 2 ? 1 : -1) * w * 0.1 : 0), h / 2);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(p.text, 0, 4);
        });
      },
    },
    image: {
      label: 'Import SVG or image',
      hint: 'An FVS / Pollen / Warping export or any picture. Dark prints; the rest is cut away.',
      params: [HEAD('_grid', 'Grid'), R('rows', 'Rows per turn', 1, 8, 1), R('cols', 'Columns', 1, 8, 1), CHK('cover', 'Fill the cell (crop)', true),
        HEAD('_tone', 'Tone'), R('dark', 'Keep below %', 5, 95, 45)],
      async raster(skin, p, extra) {
        if (!extra || !extra.img) return null;
        const img = extra.img;
        return rasterGrid(skin, p.rows, p.cols, (ctx, w, h) => {
          const k = (p.cover ? Math.max : Math.min)(w / img.width, h / img.height);
          ctx.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
        }, { lum: true, dark: p.dark / 100 });
      },
    },
  };

  // Draw one cell function into a rows × cols grid on a W × H canvas (also shifted ±H so marks
  // that cross the seam wrap), then read the pixels as states.
  function rasterGrid(skin, rows, cols, drawCell, opt) {
    opt = opt || {};
    const { W, H } = skin;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#000';
    const cw = W / cols, ch = H / rows;
    for (const shift of [-H, 0, H]) for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      ctx.save(); ctx.translate(j * cw, i * ch + shift);
      ctx.beginPath(); ctx.rect(0, 0, cw, ch); ctx.clip();
      drawCell(ctx, cw, ch, i, j);
      ctx.restore();
    }
    const d = ctx.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
    const dark = opt.dark == null ? 0.5 : opt.dark;
    for (let i = 0; i < out.length; i++) {
      const a = d[i * 4 + 3] / 255, l = 1 - a + a * (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
      out[i] = l < dark ? 2 : 0;
    }
    return out;
  }

  // Run a generator over a skin → Promise<Uint8Array>.
  async function generate(skin, key, p, extra) {
    const G = GENS[key];
    if (G.raster) return G.raster(skin, p, extra);
    const g = { L: skin.L, C: skin.C };
    const c = G.prep ? G.prep(p, g) : {};
    const { W, H, cu, cv } = skin, out = new Uint8Array(W * H), f = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const v = (y + 0.5) * cv;
      for (let x = 0; x < W; x++) out[y * W + x] = G.sample((x + 0.5) * cu, v, p, c, g);
    }
    // Coverage (out.f, 0..255): how much of each cell is foam. A cell whose neighbours all match it is all or
    // nothing; one at an edge is sampled 4 x 4, so the outline knows where the edge runs inside it.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, s = out[i];
      const edge = (x > 0 && out[i - 1] !== s) || (x < W - 1 && out[i + 1] !== s) || out[((y + H - 1) % H) * W + x] !== s || out[((y + 1) % H) * W + x] !== s;
      if (!edge) { f[i] = s === 2 ? 255 : 0; continue; }
      let n = 0;
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (G.sample((x + (a + 0.5) / 4) * cu, (y + (b + 0.5) / 4) * cv, p, c, g) === 2) n++;
      f[i] = Math.round(n / 16 * 255);
      // the cell's state stays its centre sample; the coverage only places the edge (and agrees with it, see outlines)
      if ((f[i] >= 128) !== (s === 2)) f[i] = s === 2 ? 128 : 127;
    }
    out.f = f;
    return out;
  }


  // ─── Presets ──────────────────────────────────────────────────────────────────────────────
  // Level 1: a whole look per source (`full`: values over the source's defaults; 'Default' is the defaults).
  // Level 2: a look for one section of the panel (`sections`, keyed by the section's heading key): only the
  // controls under that heading change. Reset puts a section, or the whole source, back to its level-1 preset.
  const LINE_SECTIONS = {
    _line: [
      { name: 'Few, wide', v: { dir: 'vertical', count: 3, gap: 14, wmm: 12, angle: 0 } },
      { name: 'Many, thin', v: { dir: 'vertical', count: 10, gap: 6, wmm: 4, angle: 0 } },
      { name: 'Even, full length', v: { dir: 'vertical', count: 5, gap: 0, wmm: 11, angle: 0 } },
      { name: 'Twisted', v: { dir: 'vertical', count: 6, gap: 0, wmm: 7, angle: 25 } },
      { name: 'Across the roller', v: { dir: 'horizontal', count: 6, gap: 0, wmm: 7, angle: 0 } },
    ],
    _wave: [
      { name: 'Straight', v: { edge: 'parallel', amp: 0, amp2: 0, phase: 0 } },
      { name: 'Soft wave', v: { edge: 'parallel', sharp: 0, amp: 4, period: 30, phase: 0, amp2: 0 } },
      { name: 'Zigzag', v: { edge: 'parallel', sharp: 50, amp: 5, period: 24, phase: 0, amp2: 0 } },
      { name: 'Square steps', v: { sharp: 100, edge: 'round', amp: 4, period: 24, phase: 0, amp2: 0 } },
      { name: 'Rippled', v: { edge: 'parallel', sharp: 0, amp: 4, period: 30, amp2: 1, period2: 6 } },
      { name: 'Out of phase', v: { phase: 50 } },
    ],
    _along: [
      { name: 'Whole lines', v: { dash: 0, swell: 0 } },
      { name: 'Dashed', v: { dash: 14, brk: 6, swell: 0 } },
      { name: 'Dotted', v: { dash: 3, brk: 4, swell: 0 } },
      { name: 'Swelling', v: { dash: 0, swell: 45, swellP: 30 } },
    ],
    _across: [
      { name: 'All the same', v: { wramp: 0, aramp: 0, vary: 0, hollow: 0 } },
      { name: 'Thin to thick', v: { wramp: 60, aramp: 0, vary: 0 } },
      { name: 'Calm to wild', v: { wramp: 0, aramp: 100, vary: 0 } },
      { name: 'Each its own', v: { wramp: 0, aramp: 0, vary: 50 } },
      { name: 'Hollow', v: { hollow: 3 } },
    ],
    _hand: [
      { name: 'Clean', v: { irreg: 0 } },
      { name: 'Tremor', v: { irreg: 1 } },
      { name: 'Shaky', v: { irreg: 3 } },
    ],
  };
  const PRESETS = {
    stripes: {
      full: [
        { name: 'Rings', v: { count: 6, gap: 0, wmm: 8 } },
        { name: 'Calm waves', v: { count: 4, gap: 10, wmm: 9, amp: 4, period: 30 } },
        { name: 'Dashed rings', v: { count: 5, gap: 0, wmm: 7, dash: 14, brk: 6, phase: 30 } },
        { name: 'Brush strokes', v: { count: 4, gap: 8, wmm: 12, amp: 3, period: 40, swell: 60, swellP: 35, irreg: 1.5, vary: 40, seed: 3 } },
        { name: 'Thin to thick', v: { count: 7, gap: 4, wmm: 8, edge: 'round', wramp: 50, aramp: 100, amp: 4, period: 26 } },
        { name: 'Across bands', v: { dir: 'horizontal', count: 6, wmm: 8 } },
      ],
      sections: LINE_SECTIONS,
    },
    zigzag: {
      full: [
        { name: 'Zigzag', v: { edge: 'parallel', sharp: 50, amp: 6, period: 25, count: 5, wmm: 5 } },
        { name: 'Soft wave', v: { edge: 'parallel', sharp: 0, amp: 5, period: 28, count: 4, gap: 12, wmm: 8 } },
        { name: 'Square steps', v: { sharp: 100, edge: 'round', amp: 5, period: 24, count: 3, gap: 20, wmm: 6 } },
        { name: 'Rippled', v: { edge: 'parallel', sharp: 0, amp: 4, period: 30, amp2: 1, period2: 6, count: 3, gap: 16, wmm: 8 } },
        { name: 'Outline waves', v: { sharp: 0, amp: 5, period: 28, count: 3, gap: 18, wmm: 12, hollow: 3 } },
        { name: 'Dashed zigzag', v: { sharp: 50, amp: 5, period: 26, count: 4, gap: 12, wmm: 6, dash: 16, brk: 5, phase: 25 } },
        { name: 'Hand drawn', v: { sharp: 30, amp: 4, period: 30, count: 5, gap: 10, wmm: 10, irreg: 2, vary: 50, swell: 40, swellP: 30, seed: 7 } },
      ],
      sections: LINE_SECTIONS,
    },
    glitch: {
      full: [
        { name: 'Reference roller', v: { bands: 3, arc: 45, twist: 0, seed: 7 } },
        { name: 'Many thin bands', v: { bands: 7, arc: 30, twist: 0, seed: 12 } },
        { name: 'Twisted', v: { bands: 4, arc: 50, twist: 30, seed: 7 } },
        { name: 'Heavy', v: { bands: 2, arc: 75, twist: 0, seed: 3 } },
      ],
      sections: {
        _bands: [{ name: 'Few', v: { bands: 2 } }, { name: 'Some', v: { bands: 3 } }, { name: 'Many', v: { bands: 7 } }],
        _arcs: [{ name: 'Short arcs', v: { arc: 25 } }, { name: 'Half a turn', v: { arc: 50 } }, { name: 'Long arcs', v: { arc: 80 } },
          { name: 'Straight', v: { twist: 0 } }, { name: 'Twisted', v: { twist: 30 } }],
      },
    },
    dots: {
      full: [
        { name: 'Polka', v: { rows: 6, cols: 6, size: 55, shape: 'circle', stagger: true } },
        { name: 'Big rings', v: { rows: 3, cols: 3, size: 85, shape: 'ring', stagger: false } },
        { name: 'Diamonds', v: { rows: 6, cols: 8, size: 80, shape: 'diamond', stagger: true } },
        { name: 'Crosses', v: { rows: 5, cols: 5, size: 70, shape: 'cross', stagger: false } },
        { name: 'Tiles', v: { rows: 4, cols: 4, size: 90, shape: 'square', stagger: false } },
      ],
      sections: {
        _grid: [{ name: 'Sparse', v: { rows: 3, cols: 3 } }, { name: 'Medium', v: { rows: 4, cols: 4 } }, { name: 'Dense', v: { rows: 8, cols: 8 } },
          { name: 'Staggered', v: { stagger: true } }, { name: 'In line', v: { stagger: false } }],
        _mark: [{ name: 'Small circle', v: { shape: 'circle', size: 45 } }, { name: 'Big circle', v: { shape: 'circle', size: 85 } },
          { name: 'Ring', v: { shape: 'ring', size: 80 } }, { name: 'Square', v: { shape: 'square', size: 75 } },
          { name: 'Diamond', v: { shape: 'diamond', size: 80 } }, { name: 'Cross', v: { shape: 'cross', size: 70 } }],
      },
    },
    checker: {
      full: [
        { name: 'Big squares', v: { rows: 2, cols: 2 } },
        { name: 'Fine', v: { rows: 8, cols: 8 } },
        { name: 'Long bricks', v: { rows: 6, cols: 2 } },
        { name: 'Tall bricks', v: { rows: 2, cols: 6 } },
      ],
      sections: {
        _grid: [{ name: 'Big squares', v: { rows: 2, cols: 2 } }, { name: 'Medium', v: { rows: 4, cols: 4 } }, { name: 'Fine', v: { rows: 8, cols: 8 } },
          { name: 'Long bricks', v: { rows: 6, cols: 2 } }, { name: 'Tall bricks', v: { rows: 2, cols: 6 } }],
      },
    },
    truchet: {
      full: [
        { name: 'Fine maze', v: { n: 8, w: 30, fill: false, seed: 3 } },
        { name: 'Bold loops', v: { n: 3, w: 50, fill: false, seed: 5 } },
        { name: 'Lobes', v: { n: 4, w: 35, fill: true, seed: 3 } },
      ],
      sections: {
        _grid: [{ name: 'Large', v: { n: 3 } }, { name: 'Medium', v: { n: 5 } }, { name: 'Fine', v: { n: 9 } }],
        _line: [{ name: 'Thin', v: { w: 20, fill: false } }, { name: 'Bold', v: { w: 55, fill: false } }, { name: 'Filled lobes', v: { fill: true } }],
      },
    },
    noise: {
      full: [
        { name: 'Leopard blobs', v: { scale: 14, level: 20, mode: 'blobs', seed: 5 } },
        { name: 'Topography', v: { scale: 30, level: 0, mode: 'contour lines', seed: 5 } },
        { name: 'Ridges', v: { scale: 20, level: 10, mode: 'ridges', seed: 9 } },
        { name: 'Big puddles', v: { scale: 50, level: -10, mode: 'blobs', seed: 2 } },
      ],
      sections: {
        _field: [{ name: 'Fine', v: { scale: 10 } }, { name: 'Medium', v: { scale: 22 } }, { name: 'Wide', v: { scale: 50 } }],
        _look: [{ name: 'Blobs', v: { mode: 'blobs', level: 10 } }, { name: 'Contour lines', v: { mode: 'contour lines', level: 0 } },
          { name: 'Ridges', v: { mode: 'ridges', level: 10 } }, { name: 'More foam', v: { level: 35 } }, { name: 'Less foam', v: { level: -25 } }],
      },
    },
    text: {
      full: [
        { name: 'One big word', v: { rows: 1, size: 95, stagger: false } },
        { name: 'Repeat small', v: { rows: 5, size: 70, stagger: true } },
      ],
      sections: {
        _text: [{ name: 'ORGANICA', v: { text: 'ORGANICA' } }, { name: 'WALL', v: { text: 'WALL' } }, { name: 'ROLL', v: { text: 'ROLL' } }],
        _layout: [{ name: 'One big line', v: { rows: 1, size: 95, stagger: false } }, { name: 'Two lines', v: { rows: 2, size: 80, stagger: true } },
          { name: 'Many small', v: { rows: 5, size: 70, stagger: true } }],
      },
    },
    image: {
      full: [
        { name: 'Repeat 2 x 2', v: { rows: 2, cols: 2 } },
        { name: 'Light', v: { dark: 30 } },
        { name: 'Dark', v: { dark: 65 } },
      ],
      sections: {
        _grid: [{ name: 'Once', v: { rows: 1, cols: 1 } }, { name: '2 x 2', v: { rows: 2, cols: 2 } }, { name: '3 x 3', v: { rows: 3, cols: 3 } }],
        _tone: [{ name: 'Light', v: { dark: 30 } }, { name: 'Medium', v: { dark: 45 } }, { name: 'Dark', v: { dark: 65 } }],
      },
    },
  };
  // A source's level-1 presets, 'Default' first; the values of one, over the defaults.
  const presetsOf = key => [{ name: 'Default', v: {} }].concat((PRESETS[key] || {}).full || []);
  function presetValues(key, name) {
    const p = Object.fromEntries(GENS[key].params.map(q => [q.k, q.def]));
    const pr = presetsOf(key).find(x => x.name === name) || presetsOf(key)[0];
    return Object.assign(p, pr.v);
  }
  // The keys under one heading (up to the next heading).
  function sectionKeys(key, head) {
    const ps = GENS[key].params, i = ps.findIndex(q => q.k === head), out = [];
    for (let j = i + 1; j < ps.length && ps[j].type !== 'head'; j++) out.push(ps[j].k);
    return out;
  }
  // The thinnest a line gets, square to itself, in mm: what the foam has to hold. With Edges parallel the width is
  // across the roller, so a slope s thins the line to Width / √(1 + s²) (a zigzag's flanks, a square wave's steps);
  // with Edges round it is the Width everywhere. Ramps, Variation and Swell take their thinnest line. null when the
  // source draws no lines.
  function lineThinnest(key, p, roller) {
    const G = GENS[key];
    if (!G || !G.prep || !('wmm' in p)) return null;
    const c = G.prep(p, { L: roller.L, C: circ(roller) });
    const w = p.wmm * Math.max(0.05, 1 - Math.abs(c.wr)) * (1 - c.vv / 2) * (1 - c.sw);
    if (p.hollow > 0) return Math.min(w, p.hollow);
    return p.edge === 'round' ? w : w / Math.sqrt(1 + c.maxS * c.maxS);
  }
  const sectionPresets = (key, head) => (((PRESETS[key] || {}).sections || {})[head]) || [];

  O.rollerLab = Object.assign(O.rollerLab || {}, {
    PRESETS, presetsOf, presetValues, sectionKeys, sectionPresets, lineThinnest,
    RES, ROLLERS, SHOPS, KIT, GENS,
    circ, foamWall, depths, mod, rng, SHAPE_SHARP,
    makeSkin, resample, cloneSkin, coverOf, outlines, combine, growShrink, checks, ringsOf, stencilSkin, generate,
  });
})();
