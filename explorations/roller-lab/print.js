/* Roller Lab — the A4 template: layout, tiling, SVG and a hand-written vector PDF.
 * Every sheet is drawn once into a "pen" (a list of ops in mm), then written out by two backends,
 * so the SVG preview and the PDF are the same drawing. A4 only, never bigger (Diego's printer).
 */
(function () {
  'use strict';
  const O = window.Organica;
  const RL = O.rollerLab;
  const PW = 210, PH = 297, M = 10, OV = 10;      // sheet, margin, tile overlap (mm)
  const KEEP_FILL = '#000000', HATCH = '#6f6f6f', INK = '#000000', STENCIL_CUT = '#c4c4c4';

  // ─── Text shared by the PDF guide page and the Guide tab ──────────────────────────────────
  // rings: the straight bands from RL.ringsOf(skin), [from, to] mm from edge A, or null.
  const ringList = rings => rings.map(([a, b], i) => `ring ${i + 1}: ${a}–${b} mm`).join(', ');
  function guideSteps(roller, tpl, rings) {
    if (typeof tpl === 'string') tpl = { mode: tpl };
    const mode = tpl.mode, core = tpl.core !== false;
    const C = RL.circ(roller), d = RL.depths(roller, core), eva = roller.kind === 'eva';
    const depthTxt = core ? `${d.remove} mm deep, down to the core (foam wall ${d.wall.toFixed(1)} mm): nothing stays at the bottom to touch the wall` : `${d.remove} mm deep (foam wall ${d.wall.toFixed(1)} mm: stop 1.5 mm before the core)`;
    const steps = [
      ['Measure your roller', `Wrap a strip of paper once around it and mark the overlap: that length is the circumference C. Here C = ${C.toFixed(1)} mm (D ${roller.D} mm). Measure the length L (${roller.L} mm). If yours differs by more than 1 mm, type it in the Roller tab: the template must match.`],
      ['Print at 100 %', 'Print on A4 with scaling off ("Actual size", never "Fit to page"). Check the 50 mm bar with a ruler before cutting anything.'],
    ];
    if (mode === 'flat' || eva) {
      steps.push(['Cut the sheet', `Tape the template on the ${eva ? 'EVA sheet' : 'foam sheet'} and cut along the outer frame. ${eva ? `The flat length is π × (pipe + thickness) = ${(Math.PI * (roller.pipe + roller.t)).toFixed(1)} mm, shorter than the outside: the foam stretches when it wraps.` : ''}`]);
      steps.push(['Cut the pattern flat', `Cut through the template and the sheet along every line. Lift out the hatched areas.`]);
      steps.push(['Glue on the pipe', 'Contact glue or double-sided carpet tape. Start on the START line, wrap tight, close the seam END = START. Seal the ends with tape.']);
    } else if (mode === 'stencil') {
      steps.push(['Cut the stencil flat', 'On a cutting mat, cut out the grey shapes with a fresh blade, the paper flat on the table. Leave the bridges (the thin paper bands across the shapes) and the paper strips beyond both ends of the roller: they keep the stencil in one piece. Heavier paper (120–200 g) or a clear plastic folder taped over the print tears less and can be used again.']);
      steps.push(['Wrap and colour through', 'Wrap the stencil with START on the seam, the dashed lines on the roller ends, and tape the seam and the end strips. Dab colour through the holes with a sponge that is almost dry (acrylic or ink), or one light pass of spray from 25 cm: a wet colour runs under the paper. Fill the gaps the bridges left with a brush.']);
      steps.push(['Cut along the colour', `Peel the paper off. The shapes that print are coloured on the foam: cut along their edge, ${depthTxt}, and lift out the white areas.`]);
    } else if (rings) {
      steps.push(['Put the roller on a dowel', 'Slide the sleeve on a dowel or keep it on its frame, so it turns freely and does not squash under the blade.']);
      steps.push(['Mark the rings', `Straight rings need no wrap. Lay the template along the roller, edge A on the roller's left end, and tick every ring edge with a marker; or measure from end A: ${ringList(rings)}.`]);
      steps.push(['Spin-cut each edge', `Hold the blade still and straight down on a tick and turn the roller against it, one full turn: a lathe cut, perfectly round. Depth: ${depthTxt}. Rest your hand on a block so the depth stays the same; use the depth gauge strip on the blade.`]);
      steps.push(['Peel the foam between the rings', 'Slit each band to remove once along the length, down to the core, and peel it off the core. Scrape the last crumbs away: the core must be bare between the rings.']);
    } else {
      steps.push(['Wrap the template', 'Cut the paper along the outer frame. Wrap it around the roller with the START line along the seam you choose, tape the GLUE tab underneath. Check it the way you will roll, facing the wall: edge A on your left and the writing on the template upside down. Roll downwards, as the arrow in Design shows: rolling up flips the print top to bottom.']);
      steps.push(['Transfer the lines', 'Either trace every line with a fine marker through a pin-pricked template, or cut straight through the paper into the foam (faster, a little less clean).']);
      steps.push(['Cut the outlines', `Blade straight down along every outline, ${depthTxt}. Use the depth gauge strip on the blade.`]);
      steps.push(['Lift out the hatched areas', `Cut sideways at the same depth under each hatched area and pull it away${core ? ': the core should be bare' : ''}. Tear-outs are fine: they become part of the glitch.`]);
    }
    steps.push(['Clean and test', 'Brush off the crumbs, rinse, squeeze dry. Roll first on paper with a light and a heavy hand: compare with the simulator’s pressure.']);
    steps.push(['Paint', 'Load the roller from a thin, even layer of paint spread on a board (thick paint too: it stays on the face of the foam), never by dipping it; too much paint fills the cuts. A light hand: the roller’s own weight is enough. Roll straight, at a steady speed, and turn the paper or your body for a diagonal, not the wrist. Lock the roller (a pin through the frame, or tape) to drag it: that is the skid.']);
    return steps;
  }
  const SAFETY = 'Hot knives and hot wire melt polyurethane foam into toxic fumes: work outside or with strong ventilation, FFP2 mask. Always cut away from the hand that holds the roller; slide a dowel inside the sleeve.';

  // ─── Pen ──────────────────────────────────────────────────────────────────────────────────
  function Pen() { this.ops = []; }
  Pen.prototype.op = function (o) { this.ops.push(o); return this; };

  // Trace a state mask into loops in skin mm, mirrored (template = mirror of the print).
  function loopsOf(skin, test, flip, sv) {
    return O.rollerLab.outlines(skin, test, flip).map(l => l.map(([x, y]) => [x * skin.cu, y * skin.cv * sv]));
  }

  // ─── Layout ───────────────────────────────────────────────────────────────────────────────
  function tilesFor(len, avail) { return len <= avail + 1e-6 ? 1 : Math.ceil((len - OV) / (avail - OV)); }
  function segments(len, n) {
    if (n === 1) return [[0, len]];
    const step = (len - OV) / n;
    return Array.from({ length: n }, (_, i) => [i * step, i * step + step + OV]);
  }

  function buildSheets(skin, roller, tpl) {
    const flat = tpl.mode === 'flat', stencil = tpl.mode === 'stencil';
    // Stencil: the printing shapes are cut out of the paper, so it gets paper strips beyond both ends and bridges
    // (RL.stencilSkin); no glue tab, it would cover the top of the design at the seam.
    const src = skin;
    if (stencil) skin = RL.stencilSkin(skin);
    const sv = flat && roller.kind === 'eva' ? (roller.pipe + roller.t) / roller.D : 1;
    const Lu = skin.L, Cv = skin.C * sv, tab = (!flat && !stencil && tpl.tab) ? 10 : 0;
    const lenV = Cv + tab;
    const HEAD = 16, FOOT = tpl.depth ? 52 : 26, GUT = 7;
    const AX = M + GUT, AY = M + HEAD, AW = PW - 2 * M - 2 * GUT, AH = PH - 2 * M - HEAD - FOOT;
    const o0 = { rot: false, nx: tilesFor(Lu, AW), ny: tilesFor(lenV, AH) };
    const o1 = { rot: true, nx: tilesFor(lenV, AW), ny: tilesFor(Lu, AH) };
    const o = o1.nx * o1.ny < o0.nx * o0.ny ? o1 : o0;
    const segU = segments(Lu, o.rot ? o.ny : o.nx), segV = segments(lenV, o.rot ? o.nx : o.ny);
    const data = {
      keep: loopsOf(skin, s => s === 2, true, sv),
      Lu, Cv, tab, sv, flat, rings: flat || stencil || roller.kind === 'eva' ? null : RL.ringsOf(src),
      stencil: stencil ? { pad: skin.pad, bridges: skin.bridges } : null,
    };
    const pages = [];
    const nTiles = segU.length * segV.length;
    let t = 0;
    for (let iv = 0; iv < segV.length; iv++) for (let iu = 0; iu < segU.length; iu++) {
      t++;
      const su = segU[iu], svv = segV[iv];
      const w = o.rot ? svv[1] - svv[0] : su[1] - su[0], h = o.rot ? su[1] - su[0] : svv[1] - svv[0];
      // Copies: only when the whole skin fits on one sheet.
      let cols = 1, rows = 1;
      if (nTiles === 1) {
        cols = Math.max(1, Math.floor((AW + 12) / (w + 12)));
        rows = Math.max(1, Math.floor((AH + 14) / (h + 14)));
        while (cols * rows > tpl.copies) { if (rows > 1 && (rows - 1) * cols >= tpl.copies) rows--; else if (cols > 1) cols--; else break; }
      }
      const pen = new Pen();
      header(pen, roller, skin, t, nTiles, tpl, sv);
      const totW = cols * w + (cols - 1) * 12, totH = rows * h + (rows - 1) * 14;
      const ox0 = AX + (AW - totW) / 2, oy0 = AY + Math.max(0, (AH - totH) / 2);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
        drawSkin(pen, ox0 + c * (w + 12), oy0 + r * (h + 14), o.rot, su, svv, data, { iu, iv, nu: segU.length, nv: segV.length, segU, segV });
      footer(pen, roller, tpl, flat, data.rings);
      pages.push(pen);
    }
    return { pages, tiles: nTiles, rot: o.rot, sv, bridges: stencil ? skin.bridges : 0 };
  }

  function header(pen, roller, skin, t, n, tpl, sv) {
    pen.op({ t: 'text', x: M, y: M + 4, s: 'ROLLER LAB · ' + (tpl.mode === 'flat' ? 'flat sheet' : tpl.mode === 'stencil' ? 'stencil' : 'wrap template') + ' · ' + roller.name, size: 3.6, bold: true });
    pen.op({ t: 'text', x: M, y: M + 9, size: 2.6, s: `D ${roller.D} mm · C ${skin.C.toFixed(2)} mm${sv !== 1 ? ` (flat ${(skin.C * sv).toFixed(1)} mm)` : ''} · L ${tpl.mode === 'stencil' ? `${(skin.L - 2 * skin.pad).toFixed(0)} mm + ${skin.pad.toFixed(0)} mm paper each end` : `${skin.L} mm`} · mirrored: it prints the right way round · sheet ${t} of ${n}` });
    pen.op({ t: 'text', x: PW - M, y: M + 4, size: 2.6, anchor: 'end', s: 'Print at 100 %, no fit to page' });
  }

  function drawSkin(pen, ox, oy, rot, su, sv, data, tile) {
    const { Lu, Cv, tab } = data;
    const map = rot ? (u, v) => [ox + (v - sv[0]), oy + (u - su[0])] : (u, v) => [ox + (u - su[0]), oy + (v - sv[0])];
    const rect = (u0, v0, u1, v1) => { const a = map(u0, v0), b = map(u1, v1); return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) }; };
    const mapLoops = ls => ls.map(l => l.map(([u, v]) => map(u, v)));
    const vSkin1 = Math.min(sv[1], Cv);
    if (vSkin1 > sv[0]) {
      const r = rect(su[0], sv[0], su[1], vSkin1);
      pen.op(Object.assign({ t: 'clip' }, r));
      // What stays (prints) is solid, as black is in Design; what is cut away is hatched: the frame with the kept
      // shapes as holes (even-odd), so the hatch never crosses a shape that stays.
      const keep = mapLoops(data.keep), frame = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
      if (data.stencil) {
        // Stencil: grey = cut out of the paper (the colour goes through), white = paper that stays.
        pen.op({ t: 'path', loops: keep, fill: STENCIL_CUT });
        pen.op({ t: 'path', loops: keep, stroke: INK, sw: 0.4 });
      } else {
        pen.op({ t: 'path', loops: [frame].concat(keep), hatch: HATCH });
        pen.op({ t: 'path', loops: keep, fill: KEEP_FILL });
        pen.op({ t: 'path', loops: keep, stroke: INK, sw: 0.32 });
      }
      pen.op({ t: 'unclip' });
      if (data.stencil) {
        // the roller's two ends: the paper beyond them is the strip that holds the stencil together
        for (const u of [data.stencil.pad, Lu - data.stencil.pad]) {
          if (u < su[0] || u > su[1]) continue;
          const a = map(u, sv[0]), b = map(u, vSkin1);
          pen.op({ t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: INK, sw: 0.2, dash: [1.5, 1.2] });
        }
      }
      pen.op(Object.assign({ t: 'rect', stroke: INK, sw: 0.4 }, r));
      // Ticks every 10 mm around, on both long edges, numbers every 50.
      for (let v = Math.ceil(sv[0] / 10) * 10; v <= vSkin1 + 1e-6; v += 10) {
        const big = Math.round(v) % 50 === 0;
        for (const [u, out] of [[su[0], -1], [su[1], 1]]) {
          if ((out < 0 && su[0] > 0) || (out > 0 && su[1] < Lu)) continue;
          const a = map(u, v), dir = rot ? [0, out] : [out, 0], len = big ? 3 : 1.6;
          pen.op({ t: 'line', x1: a[0], y1: a[1], x2: a[0] + dir[0] * len, y2: a[1] + dir[1] * len, stroke: INK, sw: 0.2 });
          if (big && out > 0) pen.op({ t: 'text', x: a[0] + dir[0] * 4 + (rot ? 0 : 0.2), y: a[1] + dir[1] * 4 + (rot ? 0 : 0.9), size: 2.2, s: String(Math.round(v)), anchor: rot ? 'middle' : 'start' });
        }
      }
      // Edge labels: A = the left edge of the print (the template is mirrored, so it is on the right).
      if (sv[0] <= 0) {
        const a = map(Lu, 0), b = map(0, 0);
        if (su[1] >= Lu) pen.op({ t: 'text', x: a[0] + (rot ? -1 : -1.5), y: a[1] - 1.2, size: 2.6, bold: true, anchor: 'end', s: 'A' });
        if (su[0] <= 0) pen.op({ t: 'text', x: b[0] + 1.5, y: b[1] - 1.2, size: 2.6, bold: true, s: 'B' });
        const s0 = map((su[0] + su[1]) / 2, 0);
        pen.op({ t: 'text', x: s0[0], y: s0[1] - 1.2, size: 2.4, bold: true, anchor: 'middle', s: data.flat ? 'TOP EDGE · meets the bottom edge' : 'START · the seam line', rot: rot ? -90 : 0 });
      }
    }
    // Glue tab after the end of the circumference.
    if (tab && sv[1] > Cv) {
      const r = rect(su[0], Math.max(sv[0], Cv), su[1], sv[1]);
      pen.op(Object.assign({ t: 'rect', stroke: INK, sw: 0.25, dash: [1.2, 1] }, r));
      const c = map((su[0] + su[1]) / 2, Cv + Math.min(tab, sv[1] - Cv) / 2);
      pen.op({ t: 'text', x: c[0], y: c[1] + 0.9, size: 2.4, anchor: 'middle', s: 'GLUE / TAPE under START · fold on the line', rot: rot ? -90 : 0 });
    }
    // Overlap with the next tile.
    const marks = (u0, v0, u1, v1, label) => {
      const a = map(u0, v0), b = map(u1, v1);
      pen.op({ t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: INK, sw: 0.25, dash: [2, 1] });
      for (const p of [a, b]) pen.op({ t: 'cross', x: p[0], y: p[1], r: 1.6 });
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      pen.op({ t: 'text', x: m[0], y: m[1] - 1, size: 2.2, anchor: 'middle', s: label });
    };
    if (tile.iv < tile.nv - 1) marks(su[0], sv[1] - OV, su[1], sv[1] - OV, `overlap: lay the next sheet on this line`);
    if (tile.iu < tile.nu - 1) marks(su[1] - OV, sv[0], su[1] - OV, Math.min(sv[1], Cv), 'overlap');
  }

  function footer(pen, roller, tpl, flat, rings) {
    const y0 = PH - M - (tpl.depth ? 48 : 22);
    // 50 mm check bar.
    pen.op({ t: 'rect', x: M, y: y0, w: 50, h: 4, fill: INK });
    pen.op({ t: 'text', x: M, y: y0 + 8, size: 2.4, s: 'This bar is 50 mm. If not, reprint at 100 %.' });
    // Legend.
    const lx = M + 62, sw = 6;
    const stc = tpl.mode === 'stencil';
    const leg = stc ? [
      [{ fill: STENCIL_CUT, stroke: INK }, 'Cut out: colour through'],
      [{ stroke: INK }, 'Paper: stays (ends + bridges)'],
    ] : [
      [{ fill: KEEP_FILL, stroke: INK }, 'Keep: prints'],
      [{ hatch: HATCH, stroke: INK }, flat ? 'Remove: cut out' : `Remove: cut ${RL.depths(roller, tpl.core !== false).remove} mm${tpl.core !== false ? ', to the core' : ''}`],
    ];
    leg.forEach(([st, label], i) => {
      const x = lx + i * 46;
      const sq = [[[x, y0], [x + sw, y0], [x + sw, y0 + 4], [x, y0 + 4]]];
      if (st.fill) pen.op({ t: 'path', loops: sq, fill: st.fill });
      if (st.hatch) pen.op({ t: 'path', loops: sq, hatch: st.hatch });
      pen.op({ t: 'path', loops: sq, stroke: INK, sw: 0.25 });
      pen.op({ t: 'text', x: x + sw + 1.5, y: y0 + 3.2, size: 2.2, s: label, maxW: 36 });
    });
    if (!tpl.depth) return;
    const d = RL.depths(roller, tpl.core !== false), y1 = y0 + 16;
    pen.op({ t: 'text', x: M, y: y1, size: 2.8, bold: true, s: 'Cut order' });
    const order = stc
      ? ['1  On a mat: cut out the grey shapes. Keep the bridges and the paper strips at both ends.', '2  Wrap, START on the seam; tape the seam and the end strips (dashed = roller ends).', `3  Dab colour through, sponge nearly dry, or a light spray. Fill the bridge gaps by hand.`, `4  Peel the paper. Cut along the colour edge, ${d.remove} mm deep.`]
      : flat
      ? ['1  Cut through paper and sheet along every outline.', '2  Lift out the hatched areas.', '3  Glue on the pipe: START on the seam. Facing the wall: A on your left, writing upside down.']
      : rings
        ? ['1  Straight rings: no wrap. Roller on a dowel; tick the ring edges from end A.', `2  Blade still on a tick, ${d.remove} mm deep, turn the roller one full turn.`, `3  Slit each hatched band lengthwise, peel it off${d.core ? ': bare core' : ''}.`, '4  Brush, rinse, test on paper.']
        : ['1  Wrap and tape. Facing the wall: A on your left, writing upside down. Roll down.', `2  Outlines: blade straight down, ${d.remove} mm deep${d.core ? ', to the core' : ''}.`, '3  Hatched: undercut at the same depth, pull away.', '4  Brush, rinse, test on paper.'];
    order.forEach((s, i) => pen.op({ t: 'text', x: M, y: y1 + 5 + i * 4.2, size: 2.4, s }));
    // Depth gauge strip: stick on the blade, tip at 0.
    // 1:1 — it measures the blade.
    const gw = Math.max(20, Math.ceil(d.remove + 6)), gx = PW - M - 66, gy = y1 - 2, gh = 6;
    pen.op({ t: 'text', x: gx, y: gy - 1.5, size: 2.4, bold: true, s: 'Depth gauge (1:1): cut out, tape on the blade, tip at 0' });
    pen.op({ t: 'rect', x: gx, y: gy, w: gw, h: gh, stroke: INK, sw: 0.3 });
    for (let mm = 0; mm <= gw; mm++) pen.op({ t: 'line', x1: gx + mm, y1: gy, x2: gx + mm, y2: gy + (mm % 5 ? 1.5 : 3), stroke: INK, sw: 0.12 });
    pen.op({ t: 'text', x: gx - 1, y: gy + 4.5, size: 2, anchor: 'end', s: '0' });
    [[d.remove, 'remove']].forEach(([val, lab], i) => {
      const x = gx + val;
      pen.op({ t: 'line', x1: x, y1: gy, x2: x, y2: gy + gh + 2 + i * 3.4, stroke: INK, sw: 0.4 });
      pen.op({ t: 'text', x: x + 0.8, y: gy + gh + 2 + i * 3.4, size: 2, bold: true, s: `${lab} ${val} mm` });
    });
    pen.op({ t: 'text', x: gx, y: gy + gh + 11, size: 2, s: 'Or: a strip of tape on the blade at the remove mark.' });
  }

  // ─── Diameter strip ───────────────────────────────────────────────────────────────────────
  // A paper tape that reads the roller's diameter directly: wrapped once around the foam, the START edge meets the
  // scale at π × D, and that tick is labelled D. Reading the wrap is the reliable way on soft foam (a ruler across it
  // squeezes it or misses the widest point); one mm of diameter is π mm on the tape. Ø 10 … 60 mm fits A4's width.
  // The other edge is a plain mm scale (the circumference, the repeat on the wall). Six strips per sheet.
  function diameterStripPage() {
    const pen = new Pen(), SL = PW - 2 * M, SH = 26, GAP = 9, D0 = 10, D1 = Math.floor(SL / Math.PI * 2) / 2;
    pen.op({ t: 'text', x: M, y: M + 4, size: 3.6, bold: true, s: 'ROLLER LAB · diameter strip' });
    pen.op({ t: 'text', x: M, y: M + 9, size: 2.6, s: 'Print at 100 %. Cut out one strip. Wrap it once around the foam, START underneath, snug but not squeezing.' });
    pen.op({ t: 'text', x: M, y: M + 13, size: 2.6, s: 'Read the diameter where the START edge meets the top scale; type it in Outer diameter. Bottom: mm around.' });
    pen.op({ t: 'text', x: PW - M, y: M + 4, size: 2.6, anchor: 'end', s: 'Print at 100 %, no fit to page' });
    let y = M + 20;
    for (let s = 0; s < 6; s++, y += SH + GAP) {
      const x0 = M;
      pen.op({ t: 'rect', x: x0, y, w: SL, h: SH, stroke: INK, sw: 0.3 });
      // the START edge: a solid band so the edge is easy to see through the overlap
      pen.op({ t: 'rect', x: x0, y, w: 1.2, h: SH, fill: INK });
      pen.op({ t: 'text', x: x0 + 3, y: y + SH / 2 + 1, size: 2.6, bold: true, s: 'START' });
      // top: diameter, a tick every 0.5 mm of D (π / 2 mm apart), labelled every 5 mm
      for (let d = D0; d <= D1 + 1e-9; d += 0.5) {
        const x = x0 + Math.PI * d, whole = Math.abs(d - Math.round(d)) < 1e-9, five = whole && Math.round(d) % 5 === 0;
        pen.op({ t: 'line', x1: x, y1: y, x2: x, y2: y + (five ? 6 : whole ? 4 : 2), stroke: INK, sw: five ? 0.3 : 0.15 });
        if (five) pen.op({ t: 'text', x: x0 + SL - x < 5 ? x - 0.6 : x, y: y + 9, size: 2.6, bold: true, anchor: x0 + SL - x < 5 ? 'end' : 'middle', s: 'Ø ' + Math.round(d) });   // the last one stays inside the frame
        else if (whole && d >= 20 && d <= 50) pen.op({ t: 'text', x, y: y + 6.8, size: 1.7, anchor: 'middle', s: String(Math.round(d)) });
      }
      // bottom: mm around, a tick every mm, labelled every 10
      for (let mm = 0; mm <= SL; mm++) {
        const x = x0 + mm, ten = mm % 10 === 0;
        pen.op({ t: 'line', x1: x, y1: y + SH, x2: x, y2: y + SH - (ten ? 4 : mm % 5 === 0 ? 2.8 : 1.6), stroke: INK, sw: ten ? 0.25 : 0.12 });
        if (ten && mm > 10 && mm < SL)   // 10 is under the 'mm around' label
          pen.op({ t: 'text', x, y: y + SH - 5, size: 1.9, anchor: 'middle', s: String(mm) });
      }
      pen.op({ t: 'text', x: x0 + 3, y: y + SH - 5, size: 1.9, s: 'mm around' });
      pen.op({ t: 'text', x: x0 + 3, y: y + 9, size: 1.9, s: 'diameter' });
    }
    // 50 mm check bar
    const yb = PH - M - 12;
    pen.op({ t: 'rect', x: M, y: yb, w: 50, h: 4, fill: INK });
    pen.op({ t: 'text', x: M, y: yb + 8, size: 2.4, s: 'This bar is 50 mm. If not, reprint at 100 %: the strip would read wrong.' });
    return pen;
  }

  function guidePage(roller, tpl, rings) {
    const pen = new Pen();
    pen.op({ t: 'text', x: M, y: M + 5, size: 5, bold: true, s: 'Roller Lab: cutting guide' });
    pen.op({ t: 'text', x: M, y: M + 11, size: 2.8, s: `${roller.name} · D ${roller.D} mm · C ${RL.circ(roller).toFixed(1)} mm · L ${roller.L} mm · foam wall ${RL.foamWall(roller).toFixed(1)} mm` });
    let y = M + 22;
    guideSteps(roller, tpl, rings).forEach(([h, body], i) => {
      pen.op({ t: 'text', x: M, y, size: 3.4, bold: true, s: `${i + 1}  ${h}` });
      y += 5;
      for (const line of wrap(body, 3, PW - 2 * M - 8)) { pen.op({ t: 'text', x: M + 8, y, size: 3, s: line }); y += 4.4; }
      y += 3;
    });
    pen.op({ t: 'text', x: M, y: y + 2, size: 3.4, bold: true, s: 'Safety' });
    y += 7;
    for (const line of wrap(SAFETY, 3, PW - 2 * M - 8)) { pen.op({ t: 'text', x: M + 8, y, size: 3, s: line }); y += 4.4; }
    return pen;
  }
  function wrap(text, size, width) {
    const perLine = Math.floor(width / (size * 0.5)), out = [];
    let line = '';
    for (const w of text.split(/\s+/)) {
      if ((line + ' ' + w).trim().length > perLine) { out.push(line.trim()); line = w; } else line += ' ' + w;
    }
    if (line.trim()) out.push(line.trim());
    return out;
  }

  // ─── SVG backend ──────────────────────────────────────────────────────────────────────────
  const n2 = v => String(Math.round(v * 100) / 100);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const loopsD = ls => ls.map(l => 'M' + l.map(p => n2(p[0]) + ' ' + n2(p[1])).join('L') + 'Z').join('');

  function penToSVG(pen) {
    let defs = '', body = '', clipN = 0, open = 0;
    const hatchId = 'h';
    defs += `<pattern id="${hatchId}" patternUnits="userSpaceOnUse" width="1.4" height="1.4" patternTransform="rotate(45)"><rect width="1.4" height="1.4" fill="#fff"/><line x1="0" y1="0" x2="0" y2="1.4" stroke="${HATCH}" stroke-width="0.35"/></pattern>`;
    for (const o of pen.ops) {
      const st = (o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw || 0.25}"` : '') + (o.dash ? ` stroke-dasharray="${o.dash.join(' ')}"` : '');
      if (o.t === 'clip') { const id = 'c' + (++clipN); defs += `<clipPath id="${id}"><rect x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(o.w)}" height="${n2(o.h)}"/></clipPath>`; body += `<g clip-path="url(#${id})">`; open++; }
      else if (o.t === 'unclip') { body += '</g>'; open--; }
      else if (o.t === 'rect') body += `<rect x="${n2(o.x)}" y="${n2(o.y)}" width="${n2(o.w)}" height="${n2(o.h)}" fill="${o.fill || 'none'}"${st}/>`;
      else if (o.t === 'path') { if (!o.loops.length) continue; body += `<path d="${loopsD(o.loops)}" fill-rule="evenodd" fill="${o.hatch ? `url(#${hatchId})` : o.fill || 'none'}"${st}/>`; }
      else if (o.t === 'line') body += `<line x1="${n2(o.x1)}" y1="${n2(o.y1)}" x2="${n2(o.x2)}" y2="${n2(o.y2)}"${st}/>`;
      else if (o.t === 'cross') body += `<g stroke="#000" stroke-width="0.2" fill="none"><circle cx="${n2(o.x)}" cy="${n2(o.y)}" r="${n2(o.r * 0.6)}"/><line x1="${n2(o.x - o.r)}" y1="${n2(o.y)}" x2="${n2(o.x + o.r)}" y2="${n2(o.y)}"/><line x1="${n2(o.x)}" y1="${n2(o.y - o.r)}" x2="${n2(o.x)}" y2="${n2(o.y + o.r)}"/></g>`;
      else if (o.t === 'text') {
        const anchor = o.anchor === 'end' ? 'end' : o.anchor === 'middle' ? 'middle' : 'start';
        const tf = o.rot ? ` transform="rotate(${o.rot} ${n2(o.x)} ${n2(o.y)})"` : '';
        body += `<text x="${n2(o.x)}" y="${n2(o.y)}" font-family="Helvetica, Arial, sans-serif" font-size="${o.size}" font-weight="${o.bold ? 700 : 400}" text-anchor="${anchor}"${tf}>${esc(o.s)}</text>`;
      }
    }
    while (open-- > 0) body += '</g>';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}mm" height="${PH}mm" viewBox="0 0 ${PW} ${PH}"><defs>${defs}</defs><rect width="${PW}" height="${PH}" fill="#fff"/>${body}</svg>`;
  }

  // ─── PDF backend (vector, A4, no library) ─────────────────────────────────────────────────
  // The page CTM is mm with y down, so every op uses the same numbers as the SVG.
  const ascii = s => String(s).replace(/[Ø⌀]/g, 'D').replace(/×/g, 'x').replace(/[–—]/g, '-').replace(/·/g, '-')
    .replace(/[‘’]/g, "'").replace(/[“”″]/g, '"').replace(/π/g, 'pi').replace(/[^\x20-\x7e]/g, '')
    .replace(/([()\\])/g, '\\$1');
  const rgb = hex => { const h = hex.replace('#', ''); const v = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255); return v.map(n => n.toFixed(3)).join(' '); };
  const f = v => (Math.round(v * 1000) / 1000).toString();

  function penToPDF(pen) {
    const k = 72 / 25.4, out = [`${f(k)} 0 0 ${f(-k)} 0 ${f(PH * k)} cm`, '1 j 1 J'];
    const pathOps = ls => ls.map(l => `${f(l[0][0])} ${f(l[0][1])} m ` + l.slice(1).map(p => `${f(p[0])} ${f(p[1])} l`).join(' ') + ' h').join('\n');
    const strokeSet = o => `${f(o.sw || 0.25)} w ${rgb(o.stroke)} RG ${o.dash ? `[${o.dash.map(f).join(' ')}] 0 d` : '[] 0 d'}`;
    for (const o of pen.ops) {
      if (o.t === 'clip') out.push(`q ${f(o.x)} ${f(o.y)} ${f(o.w)} ${f(o.h)} re W n`);
      else if (o.t === 'unclip') out.push('Q');
      else if (o.t === 'rect') {
        const r = `${f(o.x)} ${f(o.y)} ${f(o.w)} ${f(o.h)} re`;
        if (o.fill) out.push(`${rgb(o.fill)} rg ${r} f`);
        if (o.stroke) out.push(`${strokeSet(o)} ${r} S`);
      } else if (o.t === 'path') {
        if (!o.loops.length) continue;
        const p = pathOps(o.loops);
        if (o.fill) out.push(`${rgb(o.fill)} rg\n${p}\nf*`);
        if (o.hatch) {
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const l of o.loops) for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
          const lines = [];
          for (let c = x0 - (y1 - y0); c <= x1; c += 1.4 * Math.SQRT2) lines.push(`${f(c)} ${f(y0)} m ${f(c + (y1 - y0))} ${f(y1)} l`);
          out.push(`q 1 g\n${p}\nf*\n${p}\nW* n 0.35 w ${rgb(o.hatch)} RG [] 0 d\n${lines.join('\n')}\nS Q`);
        }
        if (o.stroke) out.push(`${strokeSet(o)}\n${p}\nS`);
      } else if (o.t === 'line') out.push(`${strokeSet(o)} ${f(o.x1)} ${f(o.y1)} m ${f(o.x2)} ${f(o.y2)} l S`);
      else if (o.t === 'cross') {
        const r = o.r, c = 0.5523 * r * 0.6, rr = r * 0.6, x = o.x, y = o.y;
        out.push(`0.2 w 0 0 0 RG [] 0 d ${f(x - r)} ${f(y)} m ${f(x + r)} ${f(y)} l ${f(x)} ${f(y - r)} m ${f(x)} ${f(y + r)} l S`);
        out.push(`${f(x + rr)} ${f(y)} m ${f(x + rr)} ${f(y + c)} ${f(x + c)} ${f(y + rr)} ${f(x)} ${f(y + rr)} c ${f(x - c)} ${f(y + rr)} ${f(x - rr)} ${f(y + c)} ${f(x - rr)} ${f(y)} c ${f(x - rr)} ${f(y - c)} ${f(x - c)} ${f(y - rr)} ${f(x)} ${f(y - rr)} c ${f(x + c)} ${f(y - rr)} ${f(x + rr)} ${f(y - c)} ${f(x + rr)} ${f(y)} c S`);
      } else if (o.t === 'text') {
        const s = ascii(o.s), w = s.length * o.size * 0.5;
        const a = (o.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        const shift = o.anchor === 'end' ? w : o.anchor === 'middle' ? w / 2 : 0;
        const x = o.x - ca * shift, y = o.y - sa * shift;
        out.push(`0 0 0 rg BT /${o.bold ? 'F2' : 'F1'} ${f(o.size)} Tf ${f(ca)} ${f(sa)} ${f(sa)} ${f(-ca)} ${f(x)} ${f(y)} Tm (${s}) Tj ET`);
      }
    }
    return out.join('\n');
  }

  function pdf(pens) {
    const objs = [];   // index i → object number i + 1
    const add = s => { objs.push(s); return objs.length; };
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add('');           // pages, filled below
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids = [];
    for (const pen of pens) {
      const c = penToPDF(pen);
      const cn = add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cn} 0 R >>`));
    }
    objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    let s = '%PDF-1.4\n%âãÏÓ\n';
    const offs = [];
    objs.forEach((o, i) => { offs.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = s.length;
    s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    s += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    // Latin-1 bytes (the 4 binary-comment chars are the only non-ASCII ones; offsets count them as 1 byte each).
    const bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i) & 0xff;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  O.rollerLab = Object.assign(O.rollerLab || {}, { buildSheets, guidePage, diameterStripPage, guideSteps, SAFETY, penToSVG, pdf, PAGE: { PW, PH } });
})();
