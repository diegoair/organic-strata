/* ─────────────────────────────────────────────────────────────────────────────
 * palette.js — the Organica Palette component (JS half).
 * Paired stylesheet: shared/palette.css  (RMX chip CSS lives there,
 * not in panel.css). The single-swatch `.color-*` CSS stays in
 * panel.css — it is universal and unduplicated.
 *
 * Consolidates three previously-separate shared pieces (old names retired
 * 2026-08-30 after every call site migrated):
 *   - Organica.createColorSwatch  (was in core.js)      → palette.swatch(<id>, …)
 *   - Organica.createPaletteChips (was organica-palette-chip.js) → palette.swatch(<el>, …)
 *   - Organica.Palette.colorAt    (score → colour math)          → palette.colorAt
 *
 * LOAD ORDER (load-bearing): core.js → palette.js → tool script.
 * Needs Organica.normalizeHex / hexToRGB255 / rgbToHex / randomHex from core.
 *
 * ── palette.swatch(target, opts) — one component, two shapes ──────────────────
 *   target is a STRING prefix  → ATTACH mode. Wires pre-existing markup:
 *     #cp-<prefix> (native <input type=color>), #hex-<prefix> (hex text field),
 *     #sw-<prefix> (visible swatch button), #btn-random-<prefix> (optional).
 *     For the labelled .color-row pattern most tools hand-write. opts:
 *     { initial, onChange(hex, rgb255) }.
 *   target is an HTMLElement    → GENERATE mode. Builds .rmx-color chips into it.
 *     opts.max > 1 ⇒ RMX strip with plus / close icons (needs shared/icons.js loaded first);  opts.max ≤ 1 ⇒ one bare chip.
 *     opts: { colors, min=1, max=8, activeIndex, onChange(colors, index, action, removedAt) }
 *     where action ∈ 'edit' | 'add' | 'remove' | 'set'. On 'remove', index is the chip to
 *     select next and removedAt is the chip that went (a caller keeping per-colour data
 *     in a parallel list needs the second; the first cannot tell 0 from 1).
 *
 *   Attach mode also takes opts.pattern = { panel, on, onToggle(on), label, title } —
 *   opt-in: a Pattern icon at the end of the row that shows the tool's own pattern
 *   controls (`panel`, placed right under the row) and reports on/off. Returned
 *   object: setPattern(on). Only Flexible Visual System's Paper uses it so far.
 *
 *   Either shape also gets a small "Pick from a palette" button (palette.pick →
 *   palette.library(): the palettes saved in TuneSutra + the built-in sets —
 *   three colour combinations and the Riso standard inks).
 *   opts.library: false leaves it out. Its menu CSS is in panel.css.
 *   Generate mode also takes opts.palettes: () => [{ name, colors:[{name,hex}] }]
 *   — the tool's own unsaved palettes, listed first (TuneSutra's gradient stops).
 *
 *   Both shapes return the SAME object:
 *     { get, set, getColors, setColors(arr, {notify}), setActive(i), rebuild }
 *   so every prior call style keeps working (swatch set/get and
 *   chips getColors/setColors/rebuild). Attach mode's chip-only methods are
 *   no-ops where they do not apply. Serialization stays the tool's job.
 *
 * Bugs fixed once, here (each was a real defect in one of the ~6 prior copies):
 *   - the visible chip colour is the wrapping <label>'s background (the
 *     <input type=color> underneath is opacity:0) — it must be repainted on
 *     every edit, not just at build time.
 *   - the single-swatch BUTTON sits over its own hidden native input; the
 *     click must be forwarded (cp.click()) or the swatch is a dead control
 *     (elementFromPoint at the swatch centre resolves to the button).
 *   - a <select> etc. writing a module-scoped `let` must go through an
 *     exported function, never a bare inline assignment, or it silently
 *     creates a disconnected global.
 * ───────────────────────────────────────────────────────────────────────────── */
(function (global) {
  'use strict';
  const Organica = global.Organica || (global.Organica = {});
  const palette = {};

  // ── colour-mapping math (score 0..1 → colour) ──────────────────────────────
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgbToHex(rgb) { return Organica.rgbToHex(rgb[0], rgb[1], rgb[2]); }
  // space 'oklab' → perceptual mix (shared/color.js; no muddy midpoint). Opt-in:
  // the default stays the gamma-sRGB lerp every existing export was made with,
  // and a tool that has not loaded color.js falls back to it.
  function mixHex(hexA, hexB, t, space) {
    if (space === 'oklab' && Organica.color) return Organica.color.mix(hexA, hexB, t);
    const a = Organica.hexToRGB255(hexA), b = Organica.hexToRGB255(hexB);
    return rgbToHex([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
  }
  // Tone/Posterize/Random/Tone+Random → a discrete index into colors[], or
  // null for 'tone' (a continuous blend with no single index). The one
  // source of truth for "which discrete swatch does this score+rnd land
  // on" — shared by rmxColor's own discrete branches below and by any
  // external classification (e.g. Pollen/Spore's plate-export feature
  // deciding which ink a point belongs to, without re-deriving this math).
  function rmxIndex(score, rnd, colors, submode) {
    const n = colors.length;
    if (n <= 1) return 0;
    const s = Math.max(0, Math.min(1, score));
    if (submode === 'random') return Math.min(n - 1, Math.floor(rnd * n));
    if (submode === 'posterize') return Math.max(0, Math.min(n - 1, Math.round(s * (n - 1))));
    if (submode === 'tonernd') {
      const raw = s * (n - 1) + (rnd - 0.5) * 1.2;
      return Math.max(0, Math.min(n - 1, Math.round(raw)));
    }
    return null;   // 'tone' — no single discrete index
  }
  function rmxColor(score, rnd, colors, submode, space) {
    const n = colors.length;
    if (n <= 0) return '#000000';
    const idx = rmxIndex(score, rnd, colors, submode);
    if (idx != null) return colors[idx];
    // 'tone' — smooth lerp between the two adjacent stops.
    const s = Math.max(0, Math.min(1, score));
    const pos = s * (n - 1), i0 = Math.max(0, Math.min(n - 1, Math.floor(pos))),
      i1 = Math.min(n - 1, i0 + 1), frac = pos - i0;
    return mixHex(colors[i0], colors[i1], frac, space);
  }

  palette.rmxIndex = rmxIndex;
  // Gate for "can this RMX config be split into N discrete plate outputs"
  // (Pollen/Spore's plate-export feature). Colornet's own channels are
  // always splittable (masks, never blended) and don't need this check.
  palette.isSplittable = function (mode, submode) { return mode === 'rmx' && submode !== 'tone'; };

  // score: 0..1 scalar. opts.mode: 'solid' | 'adaptive' | 'rmx'.
  // rmx: opts.colors[] (dark→bright), opts.submode 'tone'|'posterize'|'random'|'tonernd',
  //      opts.rnd 0..1 caller-seeded and threaded through (do NOT pass a fresh
  //      Math.random() per render — seed once and reuse, or colours reshuffle).
  // opts.space: 'oklab' blends perceptually (needs shared/color.js); omitted = sRGB, as before.
  palette.colorAt = function (score, opts) {
    opts = opts || {};
    const mode = opts.mode || 'solid';
    if (mode === 'solid') return opts.ink || '#000000';
    if (mode === 'adaptive') return mixHex(opts.ink || '#000000', opts.paper || '#ffffff', Math.max(0, Math.min(1, score)), opts.space);
    const colors = opts.colors && opts.colors.length ? opts.colors : [opts.ink || '#000000', opts.paper || '#ffffff'];
    return rmxColor(score, opts.rnd == null ? 0.5 : opts.rnd, colors, opts.submode || 'tone', opts.space);
  };
  palette.mix = mixHex;

  // ── the swatch component ───────────────────────────────────────────────────
  palette.swatch = function (target, opts) {
    opts = opts || {};
    return (typeof target === 'string') ? attachMode(target, opts) : generateMode(target, opts);
  };

  // ATTACH — wire #cp-/#hex-/#sw-/#btn-random-<prefix>. Legacy onChange(hex, rgb255).
  function attachMode(prefix, opts) {
    const onChange = opts.onChange || function () {};
    const cp = document.getElementById('cp-' + prefix);
    const hexEl = document.getElementById('hex-' + prefix);
    const sw = document.getElementById('sw-' + prefix);
    const randomBtn = document.getElementById('btn-random-' + prefix);

    function set(hex) {
      hex = Organica.normalizeHex(hex, cp.value);
      cp.value = hex;
      hexEl.value = hex;
      if (sw) sw.style.background = hex;
      onChange(hex, Organica.hexToRGB255(hex));
    }

    cp.addEventListener('input', e => set(e.target.value));
    hexEl.addEventListener('input', e => { if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) set(e.target.value); });
    if (randomBtn) randomBtn.addEventListener('click', () => set(Organica.randomHex()));
    // The swatch opens Organica's picker (the default where shared/colour-picker.js is loaded;
    // opts.picker: 'native' keeps the browser's). It drives the hidden native input and fires
    // its 'input' / 'change' events, so a tool that listens on #cp-<prefix> itself still hears it.
    if (sw) sw.addEventListener('click', () => {
      if (opts.picker === 'native' || !Organica.colorPicker) { if (opts.picker === 'native') cp.dataset.picker = 'native'; cp.click(); return; }
      const label = nameEl ? nameEl.textContent.trim() : '';
      Organica.colorPicker.open(sw, {
        value: hexEl.value,
        label: label || null,
        onInput: hex => { if (hex === cp.value) return; cp.value = hex; cp.dispatchEvent(new Event('input', { bubbles: true })); },
        onChange: () => cp.dispatchEvent(new Event('change', { bubbles: true })),
      });
    });
    if (sw) sw.setAttribute('aria-haspopup', 'dialog');
    // One tab stop per colour: the swatch button is the keyboard control (it
    // forwards to the native picker), so the invisible native input leaves the
    // tab order and the accessibility tree.
    if (sw) {   // without a swatch button the native input is the only control — leave it reachable
      cp.tabIndex = -1;
      cp.setAttribute('aria-hidden', 'true');
    }
    // Names that keep the visible label and tell the two controls apart
    // ("Ink colour", "Ink hex" — docs/UI-COPY.md rule 6). A name the tool
    // wrote itself is kept.
    const nameEl = hexEl.parentNode && hexEl.parentNode.querySelector('.color-name, .ctrl-label');
    const rowName = nameEl ? nameEl.textContent.trim() : '';
    if (rowName) {
      const base = /colou?r$/i.test(rowName) ? rowName : rowName + ' colour';   // a row labelled "Color" is not "Color colour"
      if (sw && !sw.getAttribute('aria-label') && !sw.getAttribute('aria-labelledby')) sw.setAttribute('aria-label', base);
      if (hexEl.type !== 'hidden' && !hexEl.getAttribute('aria-label') && !hexEl.getAttribute('aria-labelledby')) hexEl.setAttribute('aria-label', rowName + ' hex');
    }

    // "Pick from a palette" — one small button at the end of the colour row.
    if (opts.library !== false && hexEl.parentNode) {
      const lib = libraryButton('icon-btn');
      (randomBtn && randomBtn.parentNode === hexEl.parentNode ? randomBtn : hexEl).insertAdjacentElement('afterend', lib);
      // opts.onPalette (Nov 21, 2026 — a role tool, Organica.paletteKit.roles): a palette's name takes it WHOLE (every
      // row of the tool filled by the house role); a chip still sets this row's colour
      lib.addEventListener('click', e => {
        e.stopPropagation();
        palette.pick(lib, Object.assign({ onPick: set }, opts.onPalette ? {
          max: 99,
          onPickAll: (hexes, pal) => { const whole = pal && Organica.palettes ? Organica.palettes.get(pal.id) : null; if (whole) opts.onPalette(whole); },
        } : {}));
      });
    }

    // opts.pattern / opts.gradient (opt-in, attach mode): an icon at the end of the row that shows / hides the tool's
    // own controls (`panel`, moved right under the row) and reports on/off. Paper = colour + gradient + pattern
    // (O-141, Dec 6, 2026: the Gradient its own layer, under the Pattern). The tool draws them itself; tools that pass
    // neither are unchanged. Order on the row: Pick from a palette · Gradient · Pattern · (the tool's own buttons);
    // the panels under the row in the same order. setGradientDisabled(true) greys the button and hides its panel,
    // keeping its state (FVS: Transparent paper, O-146).
    let setPattern = function () {}, setGradient = function () {}, setGradientDisabled = function () {};
    const row = hexEl.parentNode;
    let lastBtn = row ? (row.querySelector(':scope > .pal-btn') || hexEl) : null, lastPanel = row;
    function toggle(cfg, icon, label, title) {
      const pb = document.createElement('button'), panel = cfg.panel;
      pb.type = 'button';
      pb.className = 'org-btn org-btn--sm org-btn--icon pal-' + icon + '-btn';   // pressed = the shared ink fill ([aria-pressed="true"])
      pb.setAttribute('aria-label', cfg.label || label);
      pb.title = cfg.title || title;
      pb.innerHTML = Organica.icons ? Organica.icons.get(icon, { size: 'sm' }) : '';
      lastBtn.insertAdjacentElement('afterend', pb); lastBtn = pb;
      lastPanel.insertAdjacentElement('afterend', panel); lastPanel = panel;
      let off = false;
      const setOn = on => { on = !!on; pb.setAttribute('aria-pressed', String(on)); panel.hidden = !on || off; };
      pb.addEventListener('click', () => {
        if (pb.getAttribute('aria-disabled') === 'true') return;
        const on = pb.getAttribute('aria-pressed') !== 'true';
        setOn(on);
        if (cfg.onToggle) cfg.onToggle(on);
      });
      setOn(!!cfg.on);
      const tip = pb.title;   // disabled: the reason as its title (cfg.disabledTitle)
      return { setOn, disable: d => { off = !!d; if (off) pb.setAttribute('aria-disabled', 'true'); else pb.removeAttribute('aria-disabled'); pb.title = off && cfg.disabledTitle ? cfg.disabledTitle : tip; setOn(pb.getAttribute('aria-pressed') === 'true'); } };
    }
    if (row && opts.gradient && opts.gradient.panel) {
      const t = toggle(opts.gradient, 'gradient', 'Gradient', 'Gradient — the colour fades into others');
      setGradient = t.setOn; setGradientDisabled = t.disable;
    }
    if (row && opts.pattern && opts.pattern.panel) setPattern = toggle(opts.pattern, 'pattern', 'Pattern', 'Pattern — a texture over this colour').setOn;

    if (opts.initial) set(opts.initial);

    return {
      set,
      setPattern,
      setGradient,
      setGradientDisabled,
      get: () => hexEl.value,
      getColors: () => [hexEl.value],
      setColors: (arr) => { if (arr && arr.length) set(arr[0]); },   // set() already notifies — a second onChange here fired every listener twice
      setActive: function () {},
      rebuild: function () {},
    };
  }

  // GENERATE — build .rmx-color chips into `wrap`. onChange(colors, index, action).
  function generateMode(wrap, opts) {
    const min = opts.min || 1;
    const max = opts.max || 9;   // a TuneSutra palette holds up to 9 (Diego, Nov 21, 2026: every tool takes 9)
    const onChange = opts.onChange || function () {};
    let colors = (opts.colors || ['#888888']).slice(0, max);
    while (colors.length < min) colors.push('#888888');
    let activeIndex = (opts.activeIndex == null) ? -1 : opts.activeIndex;

    function rebuild() {
      wrap.innerHTML = '';
      colors.forEach((col, i) => {
        // Organica's own popover picker (shared/colour-picker.js) is the DEFAULT wherever it is
        // loaded (Diego, Nov 17, 2026: "everywhere"); opts.picker: 'native' keeps the browser's.
        const own = opts.picker !== 'native' && Organica.colorPicker;
        const chip = document.createElement(own ? 'div' : 'label');
        chip.className = 'rmx-color' + (i === activeIndex ? ' chip-active' : '');
        paintChip(chip, i);
        if (own) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'rmx-color__pick';
          btn.setAttribute('aria-label', (opts.nameOf ? opts.nameOf(i) : 'Palette colour ' + (i + 1)) + (shadeAt(i) ? ', shaded' : '') + ', edit colour');
          btn.setAttribute('aria-haspopup', 'dialog');
          btn.addEventListener('click', () => {
            if (opts.onOpen) opts.onOpen(i);
            Organica.colorPicker.open(btn, {
              value: colors[i],
              label: opts.nameOf ? opts.nameOf(i) : null,
              onInput: hex => { if (hex !== colors[i]) setColor(i, hex); },
            });
          });
          chip.appendChild(btn);
        } else {
          const input = document.createElement('input');
          input.type = 'color';
          input.value = col;
          input.setAttribute('aria-label', 'Palette colour ' + (i + 1));
          if (opts.picker === 'native') input.dataset.picker = 'native';   // opted out: the page-wide hook leaves it alone
          input.addEventListener('input', e => setColor(i, e.target.value));
          chip.appendChild(input);
        }
        if (colors.length > min) {
          const x = document.createElement('button');
          x.type = 'button';
          x.className = 'rmx-x';
          x.innerHTML = Organica.icons ? Organica.icons.get('close', { size: 'xs' }) : '';
          x.setAttribute('aria-label', 'Remove colour ' + (i + 1));
          x.addEventListener('click', e => { e.preventDefault(); removeColor(i); });
          chip.appendChild(x);
        }
        wrap.appendChild(chip);
      });
      if (colors.length < max) {
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'rmx-add';
        add.innerHTML = Organica.icons ? Organica.icons.get('plus', { size: 'sm' }) : '';
        add.title = 'Add colour';
        add.setAttribute('aria-label', 'Add palette colour');
        add.addEventListener('click', addColor);
        wrap.appendChild(add);
      }
      if (opts.library !== false) {
        const lib = libraryButton('rmx-add');
        lib.addEventListener('click', e => {
          e.stopPropagation();
          palette.pick(lib, {
            max: max,
            extra: opts.palettes,
            // one colour: add it while there is room, otherwise it replaces the last chip
            // opts.pickInto 'active' (FVS, Nov 30, 2026 — Diego: on a first Element a picked colour did nothing, it
            // landed as a new last chip the shape does not use): it replaces the active chip, the colour in use
            onPick: hex => { if (opts.pickInto === 'active' && activeIndex >= 0 && activeIndex < colors.length) { setColor(activeIndex, hex); return; }
              if (colors.length < max) { colors.push(hex); rebuild(); onChange(colors.slice(), colors.length - 1, 'add'); } else setColors(colors.slice(0, max - 1).concat(hex), { notify: true }); },
            // a palette taken whole: with opts.onPalette the tool gets it WHOLE (Organica.palettes.get — every
            // colour with its tints and shading, Nov 20, 2026) and sets its own state; otherwise the colours
            onPickAll: (hexes, pal) => {
              const whole = opts.onPalette && pal && Organica.palettes ? Organica.palettes.get(pal.id) : null;
              if (whole) { setColors(whole.colours.map(c => c.hex)); opts.onPalette(whole, colors.slice()); }
              else setColors(hexes, { notify: true });
            },
          });
        });
        wrap.appendChild(lib);
      }
      if (opts.saveAs && Organica.palettes) saveRow();
    }
    // Save as palette… (opts.saveAs = { tool: '<the tool's visible name>', get: () => Palette }): always a NEW
    // palette in TuneSutra (Diego, Nov 20, 2026 — the original never changes), named in a prompt.
    function saveRow() {
      // one row per strip, whoever mounted the strip last (a tool remounts it when it swaps palettes)
      let old = wrap.nextElementSibling;
      while (old && old.classList.contains('org-reorder__live')) old = old.nextElementSibling;   // a sortable strip's live region sits between
      if (old && old.hasAttribute('data-pal-save')) old.remove();
      const saveRowEl = document.createElement('div');
      saveRowEl.className = 'row-btns';
      saveRowEl.setAttribute('data-pal-save', '');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mini-btn';
      b.textContent = 'Save as palette\u2026';
      b.addEventListener('click', () => {
        const P = Organica.palettes, pal = opts.saveAs.get();
        if (!pal || !pal.colours || !pal.colours.length) return;
        Organica.prompt({ title: 'Save as palette', label: 'Name', value: P.nameFor(pal, { tool: opts.saveAs.tool }), ok: 'Save' }).then(name => {
          name = name == null ? '' : String(name).trim();
          if (!name) return;
          const saved = P.saveAsNew(pal, { name: name, tool: opts.saveAs.tool });
          if (saved) Organica.notice('Palette saved as \u201c' + saved + '\u201d', { kind: 'info' });
          if (saved && opts.saveAs.onSaved) opts.saveAs.onSaved(saved);
        });
      });
      saveRowEl.appendChild(b);
      wrap.insertAdjacentElement('afterend', saveRowEl);
    }

    function setColor(i, hex) {
      colors[i] = hex;
      // Repaint the chip's own background — the <input> underneath is opacity:0,
      // so without this every pick after the first looks like a no-op.
      const chip = wrap.children[i];
      onChange(colors.slice(), i, 'edit');
      if (chip) paintChip(chip, i);   // after onChange: the tool has moved the colour's shading to the new hex
    }
    // A chip is its colour — and, when the tool gives it one (opts.shadeOf(i, hex) → { def, ctx }), its shading drawn
    // small (Diego, Nov 20, 2026: the chip shows its own shadow).
    function shadeAt(i) { return opts.shadeOf ? opts.shadeOf(i, colors[i]) : null; }
    function paintChip(chip, i) {
      chip.style.background = colors[i];
      const sh = shadeAt(i);
      if (sh && sh.def) chip.style.backgroundImage = palette.shadeImage(sh.def, colors[i], 36, 28, sh.ctx);
    }
    function addColor() {
      if (colors.length >= max) return;
      colors.push('#888888');
      rebuild();
      onChange(colors.slice(), colors.length - 1, 'add');
    }
    function removeColor(i) {
      if (colors.length <= min) return;
      colors.splice(i, 1);
      if (activeIndex >= colors.length) activeIndex = colors.length - 1;
      rebuild();
      onChange(colors.slice(), Math.max(0, i - 1), 'remove', i);   // 4th arg: the index that was removed
    }
    function setColors(arr, o) {
      colors = arr.slice(0, max);
      while (colors.length < min) colors.push('#888888');
      rebuild();
      if (o && o.notify) onChange(colors.slice(), -1, 'set');
    }
    function setActive(i) {
      activeIndex = (i == null) ? -1 : i;
      Array.prototype.forEach.call(wrap.querySelectorAll('.rmx-color'), (el, idx) => {
        el.classList.toggle('chip-active', idx === activeIndex);
      });
    }

    rebuild();
    return {
      get: () => colors[0],
      set: hex => setColor(0, hex),
      setColor: (i, hex) => setColor(i, hex),   // one chip, as a pick on it (onChange 'edit')
      getColors: () => colors.slice(),
      setColors,
      setActive,
      rebuild,
    };
  }

  // ── the palette library ────────────────────────────────────────────────────
  // What a tool picks from when it wants a list of palettes (FVS's Another palette, the colour field): the palettes
  // saved and starred in TuneSutra, through Organica.palettes — saved first. No built-ins since Nov 21, 2026 (Diego:
  // the Riso inks and the three combinations "removed everywhere": one model, one list). Synchronous, from the local
  // cache. palette.library() → [{ id, name, source, colors: [{ id, name, hex }] }]; names are the roles
  // (Organica.palettes.roleName) when a palette has none of its own.
  palette.library = function () {
    const P = Organica.palettes;
    if (P) return P.list().map(p => ({ id: p.id, name: p.name, source: p.source, builtin: false, colors: p.colors }));
    // a page without palettes.js: the saved ones, read from TuneSutra's store
    let all = {};
    try { const make = Organica.store || Organica.presetStore, st = make ? make('tunesutra') : null; all = st ? st.read() : {}; } catch (e) { all = {}; }
    return Object.keys(all).filter(name => all[name] && Array.isArray(all[name].colors)).map(name => {
      const p = all[name];
      return { id: 'saved:' + name, name: name, source: 'saved', builtin: false,
        colors: p.colors.map((hex, i) => ({ id: (p.ids && p.ids[i]) || null, name: (p.names && p.names[i]) || '', hex: Organica.normalizeHex(hex, '#888888') })) };
    });
  };

  // ── palette.pick(trigger, { onPick(hex), onPickAll(hexes)?, max? }) ─────────
  // One menu for the whole page, placed under the trigger. Each palette is a
  // name and its colours; a colour is a button. With onPickAll, a palette that
  // fits (≤ max colours) can also be taken whole by clicking its name.
  let menu = null, menuFor = null, pulled = false;
  // the library icon comes from the registry (shared/icons.js 'grid'); the
  // literal is only the fallback for a page that loads palette.js without it.
  const LIB_ICON_FALLBACK = '<svg class="ico ico--sm" data-icon="palette" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="5" width="3" height="6" rx=".6"/><rect x="6.5" y="5" width="3" height="6" rx=".6"/><rect x="10.5" y="5" width="3" height="6" rx=".6"/></svg>';
  function libraryButton(cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls + ' pal-btn';
    b.title = 'Pick from a palette';
    b.setAttribute('aria-label', 'Pick from a palette');
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-expanded', 'false');
    b.innerHTML = Organica.icons ? Organica.icons.get('palette', { size: 'sm' }) : LIB_ICON_FALLBACK;
    return b;
  }
  function closeMenu(returnFocus) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (menuFor) { menuFor.setAttribute('aria-expanded', 'false'); if (returnFocus) menuFor.focus(); }
    menuFor = null;
  }
  function ensureMenu() {
    if (menu) return;
    menu = document.createElement('div');
    menu.className = 'preset-menu pal-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Palettes');
    document.body.appendChild(menu);
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(true); });
    // one dropdown open at a time: another dropdown opening closes this menu
    document.addEventListener('organica:dropdown-open', e => { if (e.detail !== menu) closeMenu(false); });
    // arrow keys move through the menu's buttons (palette names and colours)
    menu.addEventListener('keydown', e => {
      const it = [...menu.querySelectorAll('button, a[href]')], i = it.indexOf(document.activeElement);
      if (!it.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); (it[i + 1] || it[0]).focus(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); (it[i - 1] || it[it.length - 1]).focus(); }
      else if (e.key === 'Home') { e.preventDefault(); it[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); it[it.length - 1].focus(); }
      else if (e.key === 'Tab') closeMenu(false);
    });
  }
  // The menu lists the suite's palettes (Nov 20, 2026 — Diego: only the ones saved in TuneSutra, and the starred ones):
  // Organica.palettes, grouped Saved · Starred; a tool's own extra palettes (opts.extra) first, unlabelled.
  function groupLabel(text) { const g = document.createElement('div'); g.className = 'pi-group'; g.textContent = text; return g; }
  function fillMenu(opts) {
    menu.innerHTML = '';
    const P = Organica.palettes, all = P ? P.list() : palette.library();
    const groups = [[null, opts.extra ? opts.extra() : []]];
    if (P) groups.push(['Saved', all.filter(p => p.source === 'saved')], ['Starred', all.filter(p => p.source === 'starred')]);
    else groups.push([null, all]);
    if (P && !all.length) menu.appendChild(groupLabel('No palettes yet \u2014 save or star one in Organic Palette'));
    groups.forEach(([label, pals]) => {
      if (!pals.length) return;
      if (label) menu.appendChild(groupLabel(label));
      pals.forEach(pal => paintMenuPalette(pal, opts));
    });
    finishMenu();
  }
  function paintMenuPalette(pal, opts) {
    const max = opts.max || 9, fits = pal.colors.length <= max;
    const whole = !!opts.onPickAll;
    const head = document.createElement(whole ? 'button' : 'div');
    head.className = whole ? 'preset-item' : 'pi-group';
    head.textContent = pal.name;
    if (whole) {
      head.type = 'button';
      if (fits) {
        head.title = 'Use all ' + pal.colors.length + ' colours';
        head.addEventListener('click', () => { opts.onPickAll(pal.colors.map(c => c.hex), pal); closeMenu(true); });
      } else {
        head.setAttribute('aria-disabled', 'true');
        head.title = 'Has ' + pal.colors.length + ' colours \u2014 up to ' + max + ' here';
        head.setAttribute('aria-label', pal.name + ', ' + pal.colors.length + ' colours, up to ' + max + ' here');
      }
    }
    menu.appendChild(head);
    const full = pal.source === 'saved' && Organica.palettes && Organica.shading && Organica.color ? Organica.palettes.get(pal.id) : null;   // its shading, for the chips
    const chips = document.createElement('div');
    chips.className = 'pal-chips';
    pal.colors.forEach((c, ci) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'color-swatch';
      chip.style.background = c.hex;
      const shade = full && full.colours[ci] && full.colours[ci].shade;
      if (shade) chip.style.backgroundImage = palette.shadeImage(shade, c.hex, 16, 16, Organica.palettes.ctx(full));
      chip.title = (c.name ? c.name + ' ' : '') + c.hex;
      chip.setAttribute('aria-label', chip.title);
      chip.addEventListener('click', () => { opts.onPick(c.hex, c, pal); closeMenu(true); });
      chips.appendChild(chip);
    });
    menu.appendChild(chips);
  }
  function finishMenu() {
    if (global.location && !/^\/tunesutra\//.test(global.location.pathname)) {
      const link = document.createElement('a');
      link.className = 'pal-link';
      link.href = '/tunesutra/';
      link.textContent = 'Make a palette in Organic Palette';
      menu.appendChild(link);
    }
  }
  function placeMenu(trigger) {
    const t = trigger.getBoundingClientRect(), gap = 5, margin = 12;
    const below = global.innerHeight - t.bottom - margin, above = t.top - margin;
    const w = Math.min(global.innerWidth - 2 * margin, 236);
    menu.style.width = w + 'px';
    menu.style.left = Math.max(margin, Math.min(t.right - w, global.innerWidth - margin - w)) + 'px';
    if (below >= 200 || below >= above) { menu.style.top = (t.bottom + gap) + 'px'; menu.style.bottom = 'auto'; menu.style.maxHeight = Math.max(160, below) + 'px'; }
    else { menu.style.bottom = (global.innerHeight - t.top + gap) + 'px'; menu.style.top = 'auto'; menu.style.maxHeight = Math.max(160, above) + 'px'; }
  }
  palette.pick = function (trigger, opts) {
    ensureMenu();
    if (!menu.hidden && menuFor === trigger) { closeMenu(true); return; }
    closeMenu(false);
    // One dropdown open at a time: tell the select-pickers and popovers to close.
    // (A popover hosting this trigger would close too — the menu lives in <body>,
    // so its clicks and focus are "outside" that popover anyway. Teach
    // Organica.popover about child menus when a colour row first goes in one.)
    document.dispatchEvent(new CustomEvent('organica:dropdown-open', { detail: menu }));
    fillMenu(opts);
    placeMenu(trigger);
    menu.hidden = false;
    menuFor = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    const first = menu.querySelector('button');
    if (first) first.focus();
    // The cache may be stale or empty on this device: refresh once from the
    // cloud (a no-op when signed out) and repaint the open menu — both stores (saved, starred).
    const repaint = () => { if (!menu.hidden && menuFor === trigger) { fillMenu(opts); placeMenu(trigger); } };
    if (Organica.palettes) {
      if (!pulled) { pulled = true; Organica.palettes.pull().then(repaint, () => {}); }
      if (menuUnsub) menuUnsub();
      menuUnsub = Organica.palettes.onChange(repaint);
    } else {
      const st = libraryStore();
      if (!pulled && st && st.pull) { pulled = true; st.pull().then(repaint, () => {}); }
    }
  };
  let menuUnsub = null;

  // A colour's shading as a CSS background image (an SVG of its plates, w×h): a chip shows what its colour draws.
  palette.shadeImage = function (def, hex, w, h, ctx) {
    const S = Organica.shading;
    if (!S || !def) return '';
    try {
      const plates = S.plates(def, w, h, ctx);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect width="' + w + '" height="' + h + '" fill="' + hex + '"/>' + S.platesSVG(plates, 'c', true) + '</svg>';
      return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    } catch (e) { return ''; }
  };

  Organica.palette = palette;
})(typeof window !== 'undefined' ? window : this);
