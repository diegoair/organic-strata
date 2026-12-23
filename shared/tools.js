/* tools.js — the tool list, as data. Read by the header's mega menu (shared/header.js).
   The only tool navigation since the hub's side-nav was removed (Sep 29, 2026 — the old hub is
   kept at /archive/hub-bento/); scripts/check.py fails if a link here doesn't resolve to a file.
   Load BEFORE header.js.

   Grouped (Sep 29, 2026) by what you start from, left → right the way work flows:
   shape → source image → pattern → colour → type → motion → animate an export (Murmur / Undertow / Dapple
   take an SVG exported by Pollen·Spore·Halide / Warping / Komorebi, Oct 2026). One row of seven columns,
   at most five links each. Rhizome is not one tool among the others — it chains
   them — so it lives in the menu's foot (toolsPipeline), with the explorations.

   An item is [name, path, one line on what it does] — the line is the hub's card text.

   ACTIVE TOOLS (Diego, Dec 23, 2026). Each tool is switched on or off on the owner's hub; the menus list
   only the active ones, on the home and in every tool. An inactive tool still opens at its address.
     Organica.toolState.isActive(path) → boolean (sync: the last state read here, else DEFAULTS)
     Organica.toolState.set(path, on)  → Promise, rejects when it was not saved (only the owner may write)
     Organica.toolState.pull()         → Promise, reads the table
     document 'organica:tools'         → fired when the state changed; the menu rebuilds itself
   Kept in the Supabase table tool_state (scripts/sql/tool-state.sql), cached in localStorage
   'organica.tools.active'. A page without supabase.js (privacy, terms, 404) reads the cache only. */
(function (global) {
  var Organica = global.Organica = global.Organica || {};
  Organica.tools = [
    { group: 'Form & grid',    items: [
      ['Organic Visual System', '/fvs/', 'Build a visual identity as a system: one element, a few rules, every application.'],
      ['Loom', '/loom/', 'Layout grids solved from constraints, out to HTML, SVG and PNG.'],
      ['Trellis', '/trellis/', 'Fills and animates a grid made in Loom.']
    ] },
    { group: 'From an image',  items: [
      ['Halide', '/halide/', 'A photo turned into a true 1-bit dither, traced to vector.'],
      ['Spore', '/spore/', 'Stippling from an image, with a library of SVG marks.'],
      ['Pollen', '/pollen/', 'Even, blue-noise stippling from an image, one plate per ink.'],
      ['Mote', '/mote/', 'Video or webcam turned into moving stipple.']
    ] },
    { group: 'Patterns',       items: [
      ['Warping', '/warping/', 'Wood, marble, cells and level curves from warped noise.'],
      ['Camo Turing', '/camo-turing/', 'Animal and camouflage patterns grown by reaction-diffusion.'],
      ['Radial', '/radial/', 'Radial shapes from one polar field, seven ways to draw it.'],
      ['Komorebi', '/komorebi/', 'Light through leaves, as a still image in tone bands.']
    ] },
    { group: 'Colour',         items: [
      ['Organic Palette', '/tunesutra/', 'Make, explore and save the palettes every tool uses.'],
      ['Colornet', '/colornet/', 'Splits an image into colour channels, recolours and screens them.']
    ] },
    { group: 'Type & vector',  items: [
      ['Living Path', '/livingpath/', 'Deforms and grows letters, then exports a real font.'],
      ['Apostate', '/apostate/', 'A fixed chain of 27 sliders that distorts a font.'],
      ['Sinew', '/sinew/', 'Living Path’s effects for any SVG, no font needed.']
    ] },
    { group: 'Motion',         items: [
      ['Pulsar', '/pulsar/', 'Radial shapes in motion, as a seamless loop.'],
      ['Membrane', '/membrane/', 'Points that grow along a movement and leave a trail.'],
      ['Vortex', '/vortex/', 'A conical helix in 3D, seen through its own camera.'],
      ['Mycel', '/mycel/', 'Mycelium that grows from its roots towards free space.'],
      ['Blob Boundary', '/blob-boundary/', 'A morphing outline over a live field of dots.']
    ] },
    { group: 'Animate an export', items: [
      ['Murmur', '/murmur/', 'Animates a Pollen, Spore or Halide export, mark by mark.'],
      ['Undertow', '/undertow/', 'Animates a Warping export as one slow current.'],
      ['Dapple', '/dapple/', 'Animates a Komorebi export like light through leaves.']
    ] }
  ];
  Organica.toolsPipeline = ['Rhizome', '/rhizome/', 'A node canvas that chains the tools into one pipeline.'];
  Organica.explorations = [
    ['Camo Cells', '/loom/_test-camo-cells.html', 'Every cell of a grid runs its own reaction-diffusion pattern.'],
    ['Slice Reposition', '/loom/_test-slice-reposition.html', 'Cuts any image into the cells of a Loom grid and redraws it.'],
    ['Mix Restructure', '/loom/_test-mix-restructure.html', 'Every cell of a Loom grid has its own stippling.'],
    ['Flow Field', '/explorations/flow-field/', 'Particle trails that follow a field made from noise.'],
    ['Species', '/explorations/species/', 'Generated organisms that move in a seamless loop.'],
    ['Tropism', '/explorations/tropism/', 'Three tests of Elements that turn towards a signal.'],
    ['Masking Tape', '/explorations/masking-tape/', 'A gradient, lines of tape, a figure, then the peel.'],
    ['Roller Lab', '/explorations/roller-lab/', 'Design, cut and simulate a pattern paint roller.'],
    ['Palette Layout', '/archive/tunesutra-mockups/layout/', 'A layout mockup for the palette editor.'],
    ['Gradient Panel', '/archive/tunesutra-mockups/gradient-panel/', 'Three ways to split the gradient and grain controls.'],
    ['Shadow Ink', '/archive/tunesutra-mockups/shadow-ink/', 'How painters colour a shadow, one idea at a time.'],
    ['Shadow Types', '/archive/tunesutra-mockups/shadow-types/', 'One shape and one light, with every way to draw its shadow.']
  ];

  /* ── Active tools ── */
  var KEY = 'organica.tools.active';
  var DEFAULTS = { '/fvs/': true, '/tunesutra/': true };   // no row in the table = this; a new tool starts inactive
  var state = {}, writes = 0;
  try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* first visit, or no storage */ }

  function keep(next) {
    var changed = JSON.stringify(next) !== JSON.stringify(state);
    state = next;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* not cached */ }
    if (changed) document.dispatchEvent(new CustomEvent('organica:tools'));
  }
  Organica.toolState = {
    isActive: function (path) { return typeof state[path] === 'boolean' ? state[path] : !!DEFAULTS[path]; },
    pull: function () {
      if (!Organica.sb) return Promise.reject(new Error('no connection'));
      var before = writes;
      return Organica.sb.from('tool_state').select('path, active').order('path').then(function (r) {
        if (r.error) throw r.error;
        if (before !== writes) return;   // a switch was saved meanwhile: this answer is older
        var next = {};
        r.data.forEach(function (row) { next[row.path] = row.active; });
        keep(next);
      });
    },
    set: function (path, on) {
      if (!Organica.sb) return Promise.reject(new Error('no connection'));
      return Organica.sb.from('tool_state')
        .upsert({ path: path, active: on, updated_at: new Date().toISOString() }).select('path')
        .then(function (r) {
          if (r.error) throw r.error;
          if (!r.data || !r.data.length) throw new Error('not saved');
          writes++;
          var next = {};
          Object.keys(state).concat(path).sort().forEach(function (k) { next[k] = k === path ? on : state[k]; });
          keep(next);
        });
    }
  };
  // The menus show the cached state at once and follow the table when it answers; offline they keep the cache.
  if (Organica.sb) Organica.toolState.pull().catch(function () { /* the hub reports its own read */ });
})(typeof window !== 'undefined' ? window : this);
