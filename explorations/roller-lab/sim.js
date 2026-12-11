/* Roller Lab — the simulator: one stroke, many strokes, a whole wall.
 * A stroke is a path in wall mm. At each step along it the roller touches the wall with one row
 * of its skin; which row depends on how far it has turned, and slip ("skid") makes it turn less
 * than it travels. Paint is accumulated per pixel as coverage, then laid over the wall in the
 * stroke's colour.
 */
(function () {
  'use strict';
  const O = window.Organica;
  const RL = O.rollerLab;
  const TAU = Math.PI * 2;

  // ─── Diego's hook: how one cell of the skin leaves paint ───────────────────────────────────
  // state     0 remove · 2 keep (the cell touching the wall right now)
  // pressure  0..1   how hard the roller is pushed (more pressure, more paint)
  // slip      0..1   this instant's skid: 0 = rolling clean, 1 = dragged without turning
  // load      0..1   paint left on the roller (1 = just dipped)
  // n         0..1   a noise value for this spot of the wall (use it for broken, dry edges)
  // returns   0..1   coverage left on the wall by this touch
  //
  // TODO(Diego): this is the look of the technique: shape it the way the skid looks on a real
  // wall (does a skid smear more paint or less? where does it break up?).
  function skidTransfer(state, pressure, slip, load, n) {
    if (!state) return 0;
    const drag = 1 - 0.55 * slip;                                              // dragging spreads less paint per touch
    const dry = load < 0.35 ? (n > 1 - load * 2.2 ? 1 : 0.25) : 1;             // a dry roller breaks up
    return drag * load * dry * (0.65 + 0.35 * pressure);
  }

  // ─── Wall textures ────────────────────────────────────────────────────────────────────────
  // Returns a factor 0..1 (how much paint a spot takes) and a shade for drawing the bare wall.
  function texture(kind, x, y) {
    const nz = O.noise && O.noise.fbm ? O.noise.fbm(x * 0.05, y * 0.05) : 0.5;
    const fine = O.noise && O.noise.fbm ? O.noise.fbm(x * 0.6 + 31, y * 0.6 + 17) : 0.5;
    if (kind === 'brick') {
      const bh = 75, bw = 225, row = Math.floor(y / bh), xx = x + (row % 2 ? bw / 2 : 0);
      const mortar = (y % bh) < 10 || (xx % bw) < 10;
      return mortar ? { take: 0.15, shade: 0.78 } : { take: 0.8 + 0.2 * fine, shade: 0.94 + 0.06 * nz };
    }
    if (kind === 'concrete') { const pit = fine > 0.72 ? 0.2 : 1; return { take: (0.75 + 0.25 * nz) * pit, shade: 0.9 + 0.1 * nz - (pit < 1 ? 0.08 : 0) }; }
    if (kind === 'plaster') { const ridge = Math.abs(nz - 0.5) * 2; return { take: 0.55 + 0.45 * ridge + 0.1 * fine, shade: 0.9 + 0.1 * ridge }; }
    if (kind === 'paper') return { take: 0.93 + 0.07 * fine, shade: 0.98 + 0.02 * fine };
    return { take: 1, shade: 1 };
  }

  // ─── Simulator ────────────────────────────────────────────────────────────────────────────
  function create(canvas, opts) {
    const S = {
      wall: { w: 1000, h: 700, color: '#ece7dc', tex: 'smooth' },
      strokes: [],
      k: 1, px: 0, py: 0, W: 0, H: 0,
      take: null, base: null, layers: [],
      anim: null, onChange: opts && opts.onChange,
    };
    const ctx = canvas.getContext('2d');

    function fit() {
      const r = canvas.parentElement.getBoundingClientRect();
      const maxPx = 1600;
      const k = Math.min((r.width - 2) / S.wall.w, (r.height - 2) / S.wall.h, maxPx / S.wall.w);
      S.k = k; S.W = Math.max(10, Math.round(S.wall.w * k)); S.H = Math.max(10, Math.round(S.wall.h * k));
      canvas.width = S.W; canvas.height = S.H;
      canvas.style.width = S.W + 'px'; canvas.style.height = S.H + 'px';
      bakeWall();
      S.layers = S.strokes.map(st => (st.visible ? paint(st) : null));
      draw();
    }

    function bakeWall() {
      const n = S.W * S.H;
      S.take = new Float32Array(n);
      S.base = ctx.createImageData(S.W, S.H);
      const c = hex(S.wall.color), d = S.base.data;
      for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) {
        const t = texture(S.wall.tex, x / S.k, y / S.k), i = y * S.W + x;
        S.take[i] = t.take;
        d[i * 4] = c[0] * t.shade; d[i * 4 + 1] = c[1] * t.shade; d[i * 4 + 2] = c[2] * t.shade; d[i * 4 + 3] = 255;
      }
    }

    // Paint one stroke into a coverage buffer. `upto` (mm of travel) lets the animation run it in parts.
    function paint(st, upto, buf) {
      const { skin, path } = st;
      const cov = buf || new Float32Array(S.W * S.H);
      const seg = []; let total = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l > 1e-6) { seg.push({ a, b, l, s0: total }); total += l; }
      }
      st.length = total;
      if (!seg.length) return cov;
      // The handle stays on one side for the whole stroke (decided by its overall direction).
      const dx = path[path.length - 1][0] - path[0][0], dy = path[path.length - 1][1] - path[0][1];
      const side = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? -1 : 1) : (dy >= 0 ? 1 : -1);
      const step = Math.min(3, Math.max(0.25, 0.7 / S.k));
      const across = Math.min(skin.cu, Math.max(0.25, 0.7 / S.k));
      const a0 = Math.min(1, step * S.k);
      const end = Math.min(total, upto == null ? total : upto);
      const lastsMm = Math.max(1, st.turns) * skin.C;
      let si = 0, turned = 0, prevS = 0;
      const rnd = RL.rng(st.seed);
      for (let s = 0; s <= end; s += step) {
        while (si < seg.length - 1 && s > seg[si].s0 + seg[si].l) si++;
        const g = seg[si];
        const tx = (g.b[0] - g.a[0]) / g.l, ty = (g.b[1] - g.a[1]) / g.l;
        const nx = ty * side, ny = -tx * side;   // u runs along this normal; the handle keeps its side
        // Stick-slip: the skid wavers around the set value; wobble moves the roller sideways.
        const wav = Math.sin(s * 0.013 + st.seed) * 0.5 + Math.sin(s * 0.051 + st.seed * 3) * 0.5;
        const slip = Math.min(1, Math.max(0, st.slip + wav * st.wobble * 0.35));
        turned += (s - prevS) * (1 - slip); prevS = s;
        const load = Math.max(0.04, 1 - Math.pow(s / lastsMm, 1.35));
        const row = Math.floor(RL.mod(turned + st.phase, skin.C) / skin.cv);
        const side0 = wav * st.wobble * 2.5;
        const cx = g.a[0] + tx * (s - g.s0), cy = g.a[1] + ty * (s - g.s0);
        st.turnedAt = turned + st.phase; st.sideAt = side0;
        for (let u = across / 2; u < skin.L; u += across) {
          const col = Math.min(skin.W - 1, Math.floor(u / skin.cu));
          const state = skin.m[row * skin.W + col];
          if (!state) continue;
          const off = u - skin.L / 2 + side0;
          const X = (cx + nx * off) * S.k, Y = (cy + ny * off) * S.k;
          const px = X | 0, py = Y | 0;
          if (px < 0 || py < 0 || px >= S.W || py >= S.H) continue;
          const i = py * S.W + px;
          const a = skidTransfer(state, st.pressure, slip, load, rnd()) * S.take[i] * a0;
          if (a > cov[i]) cov[i] = a;   // one stroke = one coat: overlapping touches don't stack (no sampling moiré)
        }
      }
      return cov;
    }

    function draw(extra) {
      const img = ctx.createImageData(S.W, S.H);
      img.data.set(S.base.data);
      const d = img.data;
      const blend = (cov, color, opacity) => {
        const c = hex(color);
        for (let i = 0; i < cov.length; i++) {
          const a = cov[i] * opacity;
          if (a <= 0.003) continue;
          const j = i * 4;
          d[j] += (c[0] - d[j]) * a; d[j + 1] += (c[1] - d[j + 1]) * a; d[j + 2] += (c[2] - d[j + 2]) * a;
        }
      };
      S.strokes.forEach((st, i) => { if (st.visible && S.layers[i]) blend(S.layers[i], st.color, st.opacity); });
      if (extra) blend(extra.cov, extra.st.color, extra.st.opacity);
      ctx.putImageData(img, 0, 0);
      if (S.wall.h >= 1400) human();
      if (extra && extra.head) rollerHead(extra.st, extra.head);
    }

    // A 1.75 m figure for scale, bottom right.
    function human() {
      const k = S.k, h = 1750 * k, x = S.W - 260 * k, y = S.H;
      ctx.save(); ctx.fillStyle = 'rgba(40,40,40,0.55)';
      ctx.beginPath(); ctx.arc(x, y - h + 110 * k, 110 * k, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - 230 * k, y - h + 240 * k, 460 * k, 700 * k, 90 * k); ctx.fill();
      ctx.fillRect(x - 190 * k, y - h + 880 * k, 160 * k, 870 * k); ctx.fillRect(x + 30 * k, y - h + 880 * k, 160 * k, 870 * k);
      ctx.restore();
    }
    // The roller seen from the front, on the line it is printing: the half of the skin facing you, squeezed the way a
    // cylinder squeezes it (rows near the top and bottom edge crowd together), turning as it rolls. Drawn a little
    // bigger than life (at least 120 px wide) so the pattern reads on a large wall.
    function rollerHead(st, p) {
      const sk = st.skin, R = sk.C / TAU, zoom = Math.max(S.k, 120 / sk.L);
      const w = Math.max(2, Math.round(sk.L * zoom)), h = Math.max(2, Math.round(2 * R * zoom));
      if (!S.headCv || S.headCv.width !== w || S.headCv.height !== h) { S.headCv = document.createElement('canvas'); S.headCv.width = w; S.headCv.height = h; }
      const hc = S.headCv.getContext('2d'), img = hc.createImageData(w, h), d = img.data, ink = hex(st.color);
      for (let j = 0; j < h; j++) {
        const y = (j + 0.5) / h * 2 - 1, th = Math.asin(Math.max(-1, Math.min(1, y)));   // −90° top … +90° bottom
        const shade = 0.55 + 0.45 * Math.cos(th);
        // the row touching the wall is behind, half a turn from the one facing you. Rolling down, the front scrolls down
        // at twice the roller's speed: the bottom edge shows what touches the wall a quarter turn from now.
        const row = Math.floor(RL.mod((st.turnedAt || 0) + sk.C / 2 - th * R, sk.C) / sk.cv) % sk.H;
        for (let i = 0; i < w; i++) {
          const col = Math.min(sk.W - 1, Math.floor(i / w * sk.W)), on = sk.m[row * sk.W + col] === 2, q = (j * w + i) * 4;
          const c = on ? ink : [236, 229, 214];
          d[q] = c[0] * shade; d[q + 1] = c[1] * shade; d[q + 2] = c[2] * shade; d[q + 3] = 255;
        }
      }
      hc.putImageData(img, 0, 0);
      const ang = Math.atan2(p.ty, p.tx) - Math.PI / 2;
      ctx.save(); ctx.translate(p.x * S.k, p.y * S.k); ctx.rotate(ang);
      ctx.translate((st.sideAt || 0) * S.k, 0);
      ctx.drawImage(S.headCv, -w / 2, -h / 2);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2; ctx.strokeRect(-w / 2, -h / 2, w, h);
      // the handle: a frame arm out of one end and the grip behind the stroke
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2 - 10, 0); ctx.lineTo(-w / 2 - 10, -h / 2 - 34); ctx.stroke();
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, -h / 2 - 34); ctx.lineTo(-w / 2 - 10, -h / 2 - 70); ctx.stroke();
      ctx.restore();
    }

    function add(st) {
      st = Object.assign({ id: Date.now() + Math.random(), visible: true, opacity: 0.92, seed: (Math.random() * 999) | 0 }, st);
      S.strokes.push(st);
      S.layers.push(null);
      animate(st, S.strokes.length - 1);
      changed();
      return st;
    }
    function animate(st, idx) {
      if (S.anim) { clearTimeout(S.anim.raf); finish(); }
      const cov = new Float32Array(S.W * S.H);
      paint(st, 0, cov);           // computes st.length
      // Timed, not per frame: a background pane throttles timers, and the stroke still ends on time.
      const total = st.length, t0 = performance.now(), dur = Math.min(7000, Math.max(2500, total * 6));   // about 170 mm a second
      const tick = () => {
        const done = Math.min(total, total * (performance.now() - t0) / dur);
        cov.fill(0); paint(st, done, cov);
        draw({ cov, st, head: posAt(st.path, done) });
        if (done < total) S.anim.raf = setTimeout(tick, 16); else finish();
      };
      S.anim = { st, idx, cov, raf: setTimeout(tick, 0) };
      function finish() { S.layers[S.anim.idx] = S.anim.cov; const a = S.anim; S.anim = null; paint(a.st, null, a.cov.fill(0)); draw(); changed(); }
      S.finish = finish;
    }
    function posAt(path, s) {
      let acc = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (acc + l >= s && l > 0) { const t = (s - acc) / l; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; }
        acc += l;
      }
      const a = path[path.length - 2] || path[0], b = path[path.length - 1];
      return { x: b[0], y: b[1], tx: b[0] - a[0] || 0, ty: b[1] - a[1] || 1 };
    }
    function rerender() { if (S.anim) S.finish(); S.layers = S.strokes.map(st => (st.visible ? paint(st) : null)); draw(); changed(); }
    function changed() { if (S.onChange) S.onChange(S); }

    // Roll a line: one straight pass down the wall (or across it). The first in the middle, the next ones beside it,
    // right then left (0, +1, −1, +2 …), 10 mm apart; past the edges it starts over. No drawing.
    function rollLine(base, dir) {
      const L = base.skin.L, m = 40, across = dir === 'across';
      const span = across ? S.wall.h : S.wall.w, room = Math.max(1, Math.floor((span - 2 * m + 10) / (L + 10)));
      const i = S.strokes.length % room, slot = i % 2 ? (i + 1) / 2 : -i / 2;
      const pos = Math.min(span - m - L / 2, Math.max(m + L / 2, span / 2 + slot * (L + 10)));
      const path = across ? [[m, pos], [S.wall.w - m, pos]] : [[pos, m], [pos, S.wall.h - m]];
      return add(Object.assign({}, base, { path }));
    }

    // Vertical passes side by side across the whole wall (a mural fill).
    function fillWall(base, gap, aligned) {
      const L = base.skin.L, n = Math.max(1, Math.floor((S.wall.w - 10) / (L + gap)));
      const x0 = (S.wall.w - (n * L + (n - 1) * gap)) / 2 + L / 2;
      const batch = [];
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (L + gap);
        batch.push(Object.assign({}, base, { path: [[x, 0], [x, S.wall.h]], phase: aligned ? 0 : Math.random() * base.skin.C, seed: (Math.random() * 999) | 0 }));
      }
      if (S.anim) S.finish();
      for (const st of batch) { const s2 = Object.assign({ id: Math.random(), visible: true, opacity: 0.92 }, st); S.strokes.push(s2); S.layers.push(paint(s2)); }
      draw(); changed();
    }

    function planSVG() {
      const w = S.wall.w, h = S.wall.h;
      let body = '';
      S.strokes.forEach((st, i) => {
        if (!st.visible) return;
        const d = st.path.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
        body += `<path d="${d}" fill="none" stroke="${st.color}" stroke-opacity="0.45" stroke-width="${st.skin.L}" stroke-linecap="butt" stroke-linejoin="round"/>`;
        body += `<path d="${d}" fill="none" stroke="#000" stroke-width="2"/>`;
        body += `<text x="${st.path[0][0].toFixed(1)}" y="${(st.path[0][1] + 40).toFixed(1)}" font-family="Helvetica, Arial" font-size="40" text-anchor="middle">${i + 1}</text>`;
      });
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${S.wall.color}"/>${body}</svg>`;
    }

    window.addEventListener('resize', () => fit());
    return {
      S, fit, rerender, add, rollLine, fillWall, planSVG, draw,
      setWall(w) { Object.assign(S.wall, w); fit(); changed(); },
      remove(i) { S.strokes.splice(i, 1); S.layers.splice(i, 1); draw(); changed(); },
      move(i, d) { const j = i + d; if (j < 0 || j >= S.strokes.length) return; [S.strokes[i], S.strokes[j]] = [S.strokes[j], S.strokes[i]]; [S.layers[i], S.layers[j]] = [S.layers[j], S.layers[i]]; draw(); changed(); },
      toggle(i) { const st = S.strokes[i]; st.visible = !st.visible; S.layers[i] = st.visible ? paint(st) : null; draw(); changed(); },
      clear() { if (S.anim) { clearTimeout(S.anim.raf); S.anim = null; } S.strokes = []; S.layers = []; draw(); changed(); },
      undo() { if (S.anim) S.finish(); S.strokes.pop(); S.layers.pop(); draw(); changed(); },
      png() { return new Promise(r => canvas.toBlob(r, 'image/png')); },
    };
  }

  function hex(c) { const h = (c || '#000').replace('#', ''); const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h; return [0, 2, 4].map(i => parseInt(n.substr(i, 2), 16)); }

  O.rollerLab = Object.assign(O.rollerLab || {}, { createSim: create, skidTransfer, texture });
})();
