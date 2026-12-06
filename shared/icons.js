/* Organica.icons — the one icon registry (Oct 2, 2026).
 *
 * Every chrome icon in the suite is drawn on a 16×16 grid (live area 2–14), stroked
 * with currentColor, styled ONLY by .ico in shared/icons.css (stroke weight =
 * --icon-stroke, size = --icon-* tokens). A drawing exists once, here.
 *
 *   Organica.icons.get('download')             → '<svg class="ico" data-icon="download" …>…</svg>'
 *   Organica.icons.get('plus', {size:'sm'})    → size modifier: xs · sm · md · lg · xl
 *   Organica.icons.get('close', {cls:'x'})     → extra classes
 *   Organica.icons.mount(root)                 → fills every <i data-icon="name"> placeholder
 *   Organica.icons.register('mine', '<path …/>', {fill:true})   → a tool-local extension
 *
 * Static HTML may carry the markup inline (no flash, no JS needed): keep the
 * data-icon attribute, and scripts/check.py verifies the drawing still equals the
 * registry. Filled shapes carry fill="currentColor" stroke="none" themselves.
 * A filled twin of an outline icon (star-filled) keeps its stroke, so the two draw at one size.
 * NOT here: the 26-grid thumbnail pictograms (seeds, generators, aspect icons),
 * export serialisers, the Google logo, <menu-icon>.
 * Load AFTER core.js (which creates window.Organica), BEFORE header.js. */
(function (global) {
  'use strict';
  var Organica = global.Organica = global.Organica || {};
  var F = ' fill="currentColor" stroke="none"';   // marks a filled element
  var DL = '<path d="M2.5 11v1.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V11"/>';
  var DICE = '<rect x="2.5" y="2.5" width="11" height="11" rx="2"/><circle cx="5.5" cy="5.5" r=".9"' + F + '/><circle cx="8" cy="8" r=".9"' + F + '/><circle cx="10.5" cy="10.5" r=".9"' + F + '/>';
  var EYE = '<path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z"/>';

  var REG = {
    /* ── general ─────────────────────────────────────── */
    'plus':          '<path d="M8 3v10M3 8h10"/>',
    'minus':         '<path d="M3 8h10"/>',
    'close':         '<path d="M4 4l8 8M12 4l-8 8"/>',
    'check':         '<path d="M3.5 8.5l3 3 6-7"/>',
    'chevron-down':  '<path d="M4 6l4 4 4-4"/>',
    'chevron-up':    '<path d="M4 10l4-4 4 4"/>',
    'chevron-right': '<path d="M6 4l4 4-4 4"/>',
    'chevron-left':  '<path d="M10 4L6 8l4 4"/>',
    'arrow-up':      '<path d="M8 13V3M4.5 6.5 8 3l3.5 3.5"/>',
    'arrow-down':    '<path d="M8 3v10M4.5 9.5 8 13l3.5-3.5"/>',
    'arrow-right':   '<path d="M3 8h10M9.5 4.5 13 8l-3.5 3.5"/>',
    'arrow-left':    '<path d="M13 8H3M6.5 4.5 3 8l3.5 3.5"/>',
    /* ── file / io ───────────────────────────────────── */
    'download':      '<path d="M8 2v7.2M5.3 6.7 8 9.4l2.7-2.7"/>' + DL,          // Export — save to file
    'upload':        '<path d="M8 9.2V2M5.3 4.7 8 2l2.7 2.7"/>' + DL,            // Import
    'folder-open':   '<path d="M1.5 4A1 1 0 0 1 2.5 3h2.8l1 1.3H13.5a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4Z"/>',   // Open a file / image
    'video':         '<rect x="2" y="4.5" width="8" height="7" rx="1"/><path d="m10 7 4-2v6l-4-2z"/>',
    /* ── history / run ───────────────────────────────── */
    'undo':          '<path d="M5.5 3 2.5 6l3 3"/><path d="M3 6h6.5a3.5 3.5 0 0 1 0 7H6"/>',
    'redo':          '<path d="M10.5 3l3 3-3 3"/><path d="M13 6H6.5a3.5 3.5 0 0 0 0 7H10"/>',
    'refresh':       '<path d="M13 8a5 5 0 1 1-1.6-3.65"/><path d="M13 2.3V6h-3.7"/>',   // clockwise — run again, reseed, replay
    'reset':         '<path d="M3 8a5 5 0 1 0 1.6-3.65"/><path d="M3 2.3V6h3.7"/>',      // counter-clockwise — back to defaults
    'loop':          '<path d="M3 8a5 5 0 0 1 8.5-3.5M13 8a5 5 0 0 1-8.5 3.5"/><path d="M11 2.5V5H8.5M5 13.5V11h2.5"/>',
    'dice':          DICE,
    'play':          '<path d="M5 3.5v9l7-4.5-7-4.5Z"' + F + '/>',
    'pause':         '<rect x="4" y="3.5" width="2.6" height="9" rx=".6"' + F + '/><rect x="9.4" y="3.5" width="2.6" height="9" rx=".6"' + F + '/>',
    'stop':          '<rect x="4" y="4" width="8" height="8" rx="1"' + F + '/>',
    /* ── edit ────────────────────────────────────────── */
    'trash':         '<path d="M2.5 4.5h11M6.5 4.5v-2h3v2"/><path d="M4 4.5l.7 8.1a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8.1"/>',   // delete, permanently — no inner lines: they closed at 12–14 px (Diego, Dec 1, 2026)
    'eraser':        '<path d="M6.2 13.5 2.7 10a1 1 0 0 1 0-1.4l6-6a1 1 0 0 1 1.4 0l3.2 3.2a1 1 0 0 1 0 1.4L8.5 13.5"/><path d="M6.5 13.5h7"/>',   // clear the canvas — not a bin
    'pencil':        '<path d="M10.5 2.5 13.5 5.5 6 13H3v-3l7.5-7.5Z"/>',
    'pointer':       '<path d="M4 2.5v10.5l3-2.8 2 4.3 1.8-.8-2-4.3h4.2z"/>',   // the Select tool — pick cells (FVS Symbol, Oct 28, 2026); not the select-* commands
    'brush':         '<path d="M13.5 2.5 8 8.5"/><path d="M8.8 9.3 6.7 7.2c-1.6.2-2.6 1.4-2.7 3-.1 1.2-.6 2.1-1.5 2.8 2.3.6 4.8.3 5.9-1 .5-.7.6-1.6.4-2.7Z"/>',   // the Brush tool — place a tile's content by clicking / dragging (FVS Symbol, Oct 28, 2026); not pencil (= edit)
    'lock':          '<rect x="3.5" y="7" width="9" height="6.5" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',   // lock cells — rules and Suggest leave them (FVS Selection, Oct 28, 2026)
    'lock-filled':   '<rect x="3.5" y="7" width="9" height="6.5" rx="1" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',   // locked (an icon toggle's pressed twin)
    'save':          '<path d="M3.5 2.5h8l2 2v8a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M5 2.5V6h5V2.5M5.5 10.5h5"/>',   // keep it in the library (TuneSutra palette, Genesis seed, Nov 17, 2026); not download (= Export to a file), not bookmark (= a selection)
    'eyedropper':    '<path d="M8.5 4l3.5 3.5"/><path d="M10.2 5.8l2.1-2.1a1.4 1.4 0 0 0-2-2L8.2 3.8"/><path d="M9.5 5 3.8 10.7l-.8 2.3 2.3-.8L11 6.5"/>',   // Pick from screen — the colour picker (EyeDropper API, Nov 17, 2026)
    'bookmark':      '<path d="M4.5 2.5h7v11L8 10.5l-3.5 3z"/>',   // save a selection — kept with the Symbol; not download (= Export), not pin, not library
    'copy':          '<rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 5.5V3.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>',
    'link':          '<path d="M7 9a2.5 2.5 0 0 0 3.5 0l2.5-2.5a2.5 2.5 0 0 0-3.5-3.5l-.7.7"/><path d="M9 7a2.5 2.5 0 0 0-3.5 0L3 9.5a2.5 2.5 0 0 0 3.5 3.5l.7-.7"/>',   // copy a link to this piece (FVS Library, Nov 25, 2026) — not copy (= Duplicate)
    'eye':           EYE + '<circle cx="8" cy="8" r="2"/>',
    'eye-off':       EYE + '<path d="M2.5 13.5l11-11"/>',
    'grip':          '<circle cx="6" cy="4" r="1.2"' + F + '/><circle cx="10" cy="4" r="1.2"' + F + '/><circle cx="6" cy="8" r="1.2"' + F + '/><circle cx="10" cy="8" r="1.2"' + F + '/><circle cx="6" cy="12" r="1.2"' + F + '/><circle cx="10" cy="12" r="1.2"' + F + '/>',
    'invert':        '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11z"/>',
    /* ── views ───────────────────────────────────────── */
    'grid':          '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
    'library':       '<path d="M3 3v10.5M5.75 3v10.5M8.5 3v10.5"/><path d="M10.4 3.6l2.8 9.6"/><path d="M2 13.5h12"/>',   // every saved item in one view (FVS Library) — not grid (= a layout of cells / the rail toggle)
    'fullscreen':    '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
    'full-family':   '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M8 2.5v11M2.5 8h11"/>',
    'generate':      '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M8 2.5v11M2.5 8h11"/><rect x="4" y="4" width="2.5" height="2.5" rx=".4"' + F + '/><rect x="9.5" y="9.5" width="2.5" height="2.5" rx=".4"' + F + '/>',   // fill a grid's cells for you (FVS Symbol Generate) — not refresh (= run again)
    'variations':    '<rect x="5.5" y="5.5" width="8" height="8" rx="1"/><circle cx="9.5" cy="9.5" r="2"/><path d="M3.5 11.5v-7a1 1 0 0 1 1-1h7M1.5 9.5v-7a1 1 0 0 1 1-1h7"/>',   // generated alternatives: one Figure in front, more behind it (FVS Symbol Variations + the Figure's Variations node) — Diego, Oct 9, 2026 (V3)
    'sun':           '<circle cx="8" cy="8" r="3"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3"/>',
    'moon':          '<path d="M13 9.5A5.5 5.5 0 1 1 6.5 3a4.5 4.5 0 0 0 6.5 6.5z"/>',
    'mirror':        '<path d="M6 3.5v9L1.5 8z"/><path d="M10 3.5v9L14.5 8z"'+F+'/>',   // flip left ↔ right: the shape and its filled mirror, no axis — the dashed axis and the tips closed at 12–14 px (Diego, Dec 1, 2026, option A)
    'mirror-vertical': '<path d="M3.5 6h9L8 1.5z"/><path d="M3.5 10h9L8 14.5z"'+F+'/>',   // flip top ↔ bottom: as mirror, turned (Diego, Dec 1, 2026, option A)
    'align-left':    '<path d="M1 3.5h14M1 7h9M1 10.5h12"/>',
    'align-center':  '<path d="M1 3.5h14M3.5 7h9M2 10.5h12"/>',
    'align-right':   '<path d="M1 3.5h14M6 7h9M3 10.5h12"/>',
    /* ── node graph (Organica.nodeCanvas — ledger O-35 + G7, Oct 7, 2026) ── */
    'node-foundation': '<rect x="4" y="3" width="8" height="6" rx="1"/><path d="M2.5 12.5h11"/>',   // Foundation nodes (Canvas, Grid, Palette)
    'node-canvas':   '<rect x="3" y="2.5" width="10" height="11" rx="1"/><path d="M3 5.5h10"/>',   // a Canvas node: the page (pill head, node board)
    'palette':       '<rect x="2.5" y="5" width="3" height="6" rx=".6"/><rect x="6.5" y="5" width="3" height="6" rx=".6"/><rect x="10.5" y="5" width="3" height="6" rx=".6"/>',   // a palette: a row of colour chips — the Palette node AND "Pick from a palette" (Diego, Oct 8, 2026, option D; took that second meaning off grid)
    'node-element':   '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 13.5A11 11 0 0 1 13.5 2.5"/>',   // an Element (step + node pill): one tile with its mark — Diego, Oct 9, 2026 (E1)
    'node-component': '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M8 2.5v11M2.5 8h11M2.5 8A5.5 5.5 0 0 1 8 2.5M8 8a5.5 5.5 0 0 1 5.5-5.5M2.5 13.5A5.5 5.5 0 0 1 8 8M8 13.5A5.5 5.5 0 0 1 13.5 8"/>',   // a Component (step + node pill): the same tile repeated 2×2 — Diego, Oct 9, 2026 (C3)
    'node-set':       '<rect x="2.5" y="6.5" width="11" height="7" rx="1"/><path d="M4 4.5h8M5.5 2.5h5"/>',   // a Set node: cards stacked in order — not copy, not library (pill head)
    'node-cell-rules':     '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M8 2.5v11M2.5 8h11M9.8 11.6a1.8 1.8 0 1 1 1.8-1.8"/>',   // a Cell rules node: a grid, one cell turning (pill head)
    'node-component-rule': '<path d="M3 7V3h4M9 3h4v4M13 9v4H9M7 13H3V9"/>',   // a Component rule node: four corners turning (pill head)
    'node-repeat':         '<rect x="2.5" y="2.5" width="5" height="5" rx=".8"/><path d="M10 5h3.5M12 3.5 13.5 5 12 6.5M5 10v3.5M3.5 12 5 13.5 6.5 12"/>',   // a Repeat in grid node: one tile, repeated across and down — not grid (pill head)
    'node-composition':    '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><rect x="5" y="5" width="6" height="3.5" rx=".5" stroke-dasharray="1.6 1.2"/><path d="M5 11h6"/>',   // a Composition node: a region inside the figure (pill head)
    'node-transform':      '<path d="M8 2v12" stroke-dasharray="1.5 1.6"/><path d="M5.5 5 3 8l2.5 3M10.5 4.5a3.5 3.5 0 0 1 0 7M10.5 11.5h1.8V9.7"/>',   // a Rotate & mirror node: a mirror axis + a turn (pill head)
    'fvs-symbol':      '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M6.2 2.5v11M9.8 2.5v11M2.5 6.2h11M2.5 9.8h11M2.5 6.2A3.7 3.7 0 0 1 6.2 2.5M9.8 13.5a3.7 3.7 0 0 1 3.7-3.7M6.2 9.8A3.7 3.7 0 0 1 9.8 6.2"/>',   // the FVS Symbol step: a 3×3 grid, some cells with the mark — after Element (one tile) and Component (2×2) — Diego, Oct 9, 2026 (S1)
    'fvs-figure':      '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><circle cx="8" cy="8" r="2.75"/><path d="M2.5 5.25A2.75 2.75 0 0 0 5.25 2.5M10.75 2.5A2.75 2.75 0 0 0 13.5 5.25M13.5 10.75A2.75 2.75 0 0 0 10.75 13.5M5.25 13.5A2.75 2.75 0 0 0 2.5 10.75"/>',   // the FVS Figure (step + card + node tile): the grid gone, the arcs joined into one figure — after Element, Component, Symbol — Diego, Oct 9, 2026 (F1)
    'node-content':  '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M5 11l3-6 3 6z"/>',   // Content nodes (saved Element / Component / Symbol)
    'node-rule':     '<circle cx="4" cy="8" r="1.5"/><path d="M5.5 8h3l3-3.5M8.5 8l3 3.5"/>',   // Rule nodes
    'node-output':   '<rect x="2.5" y="4" width="8" height="8" rx="1"/><path d="M8 8h5.5M11.5 6l2 2-2 2"/>',   // Output nodes (Figure, Export)
    'tidy':          '<rect x="2.5" y="2.5" width="6" height="4" rx="1"/><rect x="10.5" y="2.5" width="3" height="4" rx="1"/><rect x="2.5" y="9.5" width="3" height="4" rx="1"/><rect x="7.5" y="9.5" width="6" height="4" rx="1"/>',   // Tidy up: sections of any size put in rows (FVS Element board, Dec 4, 2026) — not grid (the Grid)
    'fit-view':      '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',   // Fit all — the view, not "reset" (= defaults)
    'fit-selection': '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/><rect x="6" y="6" width="4" height="4" rx=".5"/>',
    'figure-from':   '<rect x="2.5" y="2.5" width="5" height="5" rx=".8"/><rect x="8.5" y="8.5" width="5" height="5" rx=".8"/><path d="M7.5 5h3.5v3.5"/><path d="M9.3 6.8 11 8.5l1.7-1.7"/>',   // New Figure from this (a variation → its own Figure) — not copy (= Duplicate)
    'pin':           '<path d="M6 2.5h4l-.5 4 2 2v1h-7v-1l2-2z"/><path d="M8 9.5v4"/>',   // Pin a variation (keeps its seed)
    'pin-filled':    '<path d="M6 2.5h4l-.5 4 2 2v1h-7v-1l2-2z" fill="currentColor"/><path d="M8 9.5v4"/>',   // pinned (an icon toggle's pressed twin)
    'star':          '<path d="M8 2.8l1.5 3.4 3.7.4-2.8 2.5.8 3.7L8 10.9l-3.2 1.9.8-3.7-2.8-2.5 3.7-.4z"/>',   // Star a palette (TuneSutra: the Starred filter) — not pin (= keep a variation's seed), not bookmark (= save a selection)
    'star-filled':   '<path d="M8 2.8l1.5 3.4 3.7.4-2.8 2.5.8 3.7L8 10.9l-3.2 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="currentColor"/>',   // the same star, starred (stroke kept, so both are one size)
    'alert':         '<path d="M8 2.5 14 13H2z"/><path d="M8 6.5v3"/><circle cx="8" cy="11.2" r=".7"' + F + '/>',   // a node error / something to look at
    'select-row':    '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><rect x="2.5" y="6.5" width="11" height="3"' + F + '/>',
    'select-column': '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><rect x="6.5" y="2.5" width="3" height="11"' + F + '/>',
    'select-class':  '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><rect x="3.5" y="3.5" width="3.5" height="3.5"' + F + '/><rect x="9" y="9" width="3.5" height="3.5"' + F + '/>',
    // a selection of cells (FVS selection bar)
    'select-range':  '<path d="M2.5 5V2.5H5M11 2.5h2.5V5M13.5 11v2.5H11M5 13.5H2.5V11"/><rect x="5.5" y="5.5" width="5" height="5"' + F + '/>',
    /* ── glyph editor (Apostate / Living Path) ───────── */
    'edit-points':   '<path d="M2.5 13.5 6 12l6.2-6.2a1.4 1.4 0 0 0 0-2L11.7 3.3a1.4 1.4 0 0 0-2 0L3.5 9.5l-1 4Z"/><circle cx="10.5" cy="4.8" r="1"/>',
    'add-point':     '<circle cx="8" cy="8" r="6" stroke-dasharray="2 2"/><path d="M8 5.5v5M5.5 8h5"/>',
    'handles':       '<path d="M3 12 8 4l5 8"/><circle cx="3" cy="12" r="1.4"/><circle cx="8" cy="4" r="1.4"/><circle cx="13" cy="12" r="1.4"/>',
    'outline':       '<rect x="3" y="3" width="10" height="10" rx="1.5"/>',
    'legible':       '<path d="M3 12V4M3 4h6M3 8h4.5"/><path d="M10.5 12V6.5c0-1 .6-1.5 1.5-1.5s1.5.5 1.5 1.5V12M10.5 9h3"/>',
    /* ── Living Path quick phrases / FVS layer roles ─── */
    'phrase-melt':   '<path d="M8 2.4c-2.6 3.5-4 5.6-4 7.6a4 4 0 0 0 8 0c0-2-1.4-4.1-4-7.6z"/>',
    'phrase-path':   '<path d="M2.5 12.5c2-.6 2.4-4 4.5-4s2.4 3.2 4.5 3.2 2-4.2 2-4.2"/><circle cx="2.6" cy="12.4" r="1.1"' + F + '/>',
    'phrase-rhizome':'<path d="M8 14V7.5M8 7.5 4.4 4M8 7.5l3.6-3.6M8 10.8 5.4 8.2"/>',
    'phrase-sprout': '<path d="M8 3v10M3 8h10M4.6 4.6l6.8 6.8M11.4 4.6l-6.8 6.8"/>',
    'role-fill':     '<circle cx="8" cy="8" r="5.5"' + F + '/>',
    'role-container':'<circle cx="8" cy="8" r="5.5"/><path d="M4.5 10.5l6-6M6 12l6-6M3.8 8.2l4.4-4.4"/>',
    'role-mask':     '<path fill-rule="evenodd" d="M2 2h12v12H2z M8 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z"' + F + '/>',
    'swap':          '<path d="M3 5.5h9.5M10 3l2.5 2.5L10 8M13 10.5H3.5M6 8l-2.5 2.5L6 13"/>',
    'pattern':       '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 8.5l6-6M2.5 13.5l11-11M7.5 13.5l6-6"/>',
    'gradient':      '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><circle cx="5.25" cy="5.25" r="1"' + F + '/><circle cx="5.25" cy="8" r="1"' + F + '/><circle cx="5.25" cy="10.75" r="1"' + F + '/><circle cx="8" cy="6.6" r=".8"' + F + '/><circle cx="8" cy="9.4" r=".8"' + F + '/><circle cx="10.75" cy="8" r=".6"' + F + '/>',   // a colour fading: the Paper gradient (Dec 6, 2026, O-144)
    'role-pattern':  '<path d="M2 6l4-4M2 10l8-8M2 14l12-12M6 14l8-8M10 14l4-4"/>',
    /* ── Flexible Visual System ──────────────────────── */
    'fvs-contain':   '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><circle cx="8" cy="8" r="2.6"/>',
    'fvs-fill':      '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><ellipse cx="8" cy="8" rx="4.4" ry="2.6"/>',
    'fvs-cover':     '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M4.67 3.5A5.6 5.6 0 0 0 4.67 12.5M11.33 3.5A5.6 5.6 0 0 1 11.33 12.5"/>',
    'fvs-repeat':    '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><circle cx="4.6" cy="8" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="11.4" cy="8" r="1.4"/>',   // Fit › Repeat: copies along the cell (Nov 26, 2026, O-111 b)
    'fvs-fixed':     '<rect x="1.5" y="3.5" width="13" height="9" rx="1" stroke-dasharray="2 2.1"/><circle cx="8" cy="8" r="2"/>',
    'fvs-grid':      '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M6.17 2.5v11M9.83 2.5v11M2.5 6.17h11M2.5 9.83h11"/>',
    'fvs-clip':      '<rect x="3" y="3" width="10" height="10" rx="1"/><path d="M6.5 13A6.5 6.5 0 0 1 13 6.5"/>',
    'fvs-crop':      '<rect x="4" y="5" width="8" height="6" rx="1"/><circle cx="8" cy="8" r="6.2" stroke-dasharray="2 2.05"/>',
    'fvs-guides':    '<path d="M6 1.5v13M1.5 10h13" stroke-dasharray="2 2.1"/>',
    'fvs-letters':   '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M5.5 11L8 5l2.5 6M6.4 9h3.2"/>',   // Show letters — each cell's content as A B C (FVS Symbol, Oct 28, 2026)
    'fvs-tile':      '<rect x="5.5" y="5.5" width="5" height="5"/><path d="M1.5 5.5h2.5M1.5 10.5h2.5M12 5.5h2.5M12 10.5h2.5M5.5 1.5V4M10.5 1.5V4M5.5 12v2.5M10.5 12v2.5"/>',
    'fvs-mirror-side': '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M8 1.5v13" stroke-dasharray="1.5 1.6"/><path d="M4 4h2.5l-2.5 2.5zM12 4h-2.5l2.5 2.5zM4 9.5h2.5l-2.5 2.5zM12 9.5h-2.5l2.5 2.5z"' + F + '/>',   // Mirror › Side by side: every other column mirrored left–right (FVS Component, Diego, Oct 22, 2026)
    'fvs-mirror-above': '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M1.5 8h13" stroke-dasharray="1.5 1.6"/><path d="M4 4h2.5l-2.5 2.5zM9.5 4h2.5l-2.5 2.5zM4 12h2.5l-2.5 -2.5zM9.5 12h2.5l-2.5 -2.5z"' + F + '/>',   // Mirror › Above and below: every other row mirrored top–bottom (FVS Component, Diego, Oct 22, 2026)
    'fvs-mirror-around': '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M8 1.5v13" stroke-dasharray="1.5 1.6"/><path d="M1.5 8h13" stroke-dasharray="1.5 1.6"/><path d="M4 4h2.5l-2.5 2.5zM12 4h-2.5l2.5 2.5zM4 12h2.5l-2.5 -2.5zM12 12h-2.5l2.5 -2.5z"' + F + '/>',   // Mirror › All around: each neighbour a mirror image, both ways (FVS Component, Diego, Oct 22, 2026)
    'fvs-pattern-alternate': '<rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="M5 3.5v9M8 3.5v9M11 3.5v9" stroke-dasharray="1.5 1.6"/>',   // Mirror › Pattern Alternate: a mirror line between every two cells (F F′ F F′) — the dashed lines are the mirrors, as in the Mirror icons (FVS Component, Diego, Oct 22, 2026: variant E2)
    'fvs-pattern-pairs': '<rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="M5 3.5v9M11 3.5v9" stroke-dasharray="1.5 1.6"/>',   // Mirror › Pattern In pairs: a mirror line every two cells (F F′ F′ F) (FVS Component, Diego, Oct 22, 2026: variant E2)
    'fvs-pattern-book': '<rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="M8 3.5v9" stroke-dasharray="1.5 1.6"/>',   // Mirror › Pattern Book: one mirror line in the middle (F F F′ F′) (FVS Component, Diego, Oct 22, 2026: variant E2)
    'fvs-rule-custom': '<rect x="2.5" y="2.5" width="8.5" height="8.5" rx="1"/><path d="M6.75 2.5V11M2.5 6.75H11"/><path d="M13.5 9a4.5 4.5 0 0 1-4.5 4.5"/><path d="M10.75 11.75 9 13.5l1.75 1.75"/>',   // a rule with a transformation added — FVS Rule menu "Custom" (Oct 21, 2026)
    'fvs-snap':      '<path d="M3.5 2.5h3v6a1.5 1.5 0 0 0 3 0v-6h3v6a4.5 4.5 0 0 1-9 0z"/><path d="M3.5 5.5h3M9.5 5.5h3"/>',
    'fvs-tile-grid': '<rect x="2" y="2" width="5.5" height="5.5"/><rect x="8.5" y="2" width="5.5" height="5.5"/><rect x="2" y="8.5" width="5.5" height="5.5"/><rect x="8.5" y="8.5" width="5.5" height="5.5"/>',
    'fvs-tile-brick': '<rect x="2" y="2" width="5.5" height="5.5"/><rect x="8.5" y="2" width="5.5" height="5.5"/><rect x="5.25" y="8.5" width="5.5" height="5.5"/><path d="M1 8.5h3.25v5.5H1M15 8.5h-3.25v5.5H15"/>',
    'fvs-tile-halfdrop': '<rect x="2" y="2" width="5.5" height="5.5"/><rect x="2" y="8.5" width="5.5" height="5.5"/><rect x="8.5" y="5.25" width="5.5" height="5.5"/><path d="M8.5 1v3.25H14V1M8.5 15v-3.25H14V15"/>',
    'fvs-turn-none': '<path d="M2.25 7.25A5 5 0 0 1 7.25 2.25M8.75 7.25A5 5 0 0 1 13.75 2.25M2.25 13.75A5 5 0 0 1 7.25 8.75M8.75 13.75A5 5 0 0 1 13.75 8.75"/>',
    'fvs-turn-alternate': '<path d="M2.25 7.25A5 5 0 0 1 7.25 2.25M13.75 2.25A5 5 0 0 1 8.75 7.25M7.25 8.75A5 5 0 0 1 2.25 13.75M8.75 13.75A5 5 0 0 1 13.75 8.75"/>',
    'fvs-turn-quarter': '<path d="M2.25 7.25A5 5 0 0 1 7.25 2.25M8.75 2.25A5 5 0 0 1 13.75 7.25M7.25 13.75A5 5 0 0 1 2.25 8.75M13.75 8.75A5 5 0 0 1 8.75 13.75"/>',
    'pad-horizontal': '<path d="M2.5 2.5v11M13.5 2.5v11"/><rect x="5.5" y="5" width="5" height="6" rx="1"/>',
    'pad-vertical': '<path d="M2.5 2.5h11M2.5 13.5h11"/><rect x="5" y="5.5" width="6" height="5" rx="1"/>',
    'pad-sides':    '<path d="M5 2.5h6M13.5 5v6M11 13.5H5M2.5 11V5"/>',
    'pad-left':     '<path d="M2.5 2.5v11"/><rect x="6" y="5" width="7.5" height="6" rx="1"/>',
    'pad-top':      '<path d="M2.5 2.5h11"/><rect x="5" y="6" width="6" height="7.5" rx="1"/>',
    'pad-right':    '<path d="M13.5 2.5v11"/><rect x="2.5" y="5" width="7.5" height="6" rx="1"/>',
    'pad-bottom':   '<path d="M2.5 13.5h11"/><rect x="5" y="2.5" width="6" height="7.5" rx="1"/>',
    'fvs-cell-square':   '<rect x="3" y="3" width="10" height="10" rx="1"/>',
    'fvs-cell-circle':   '<circle cx="8" cy="8" r="5.5"/>',
    'fvs-cell-triangle': '<path d="M8 2.5 14 13H2z"/>',
    'fvs-cell-hexagon':  '<path d="M2 8 5 2.8h6L14 8l-3 5.2H5z"/>',
    'fvs-cell-rectangle': '<rect x="4" y="2" width="8" height="12" rx="1"/>',
    'fvs-diamond':   '<path d="M1.5 12.5h8l5-9h-8z"/>',
    'fvs-match':     '<path d="M1.5 8 4.75 2.4h6.5L14.5 8l-3.25 5.6h-6.5z"/><path d="M5 8l1.5-2.6h3L11 8l-1.5 2.6h-3z"/>',
    'fvs-cell-fit':  '<path d="M5 3H3v10h2M11 3h2v10h-2"/><circle cx="8" cy="8" r="2.5"/>',   // Cell fit — the group (Fit + Anchor): a content held by the cell's two sides; open sides, so never one of the Fit modes (Dec 3, 2026)
    'transparent':     '<path d="M2 2h4v4H2zM10 2h4v4h-4zM6 6h4v4H6zM2 10h4v4H2zM10 10h4v4h-4z"/><rect x="2" y="2" width="12" height="12"/>',
    // FVS Symbol › Selection as icons (Diego, Dec 1, 2026 — after a 14 px legibility pass: no dashes, ≥ 3 units between lines)
    'rotate-left':   '<rect x="2.5" y="7.5" width="6" height="6" rx="1"/><path d="M13 10A7 7 0 0 0 6 3"/><path d="M8 1 6 3l2 2"/>',   // rotate one step counter-clockwise — not undo / reset
    'rotate-right':  '<rect x="7.5" y="7.5" width="6" height="6" rx="1"/><path d="M3 10A7 7 0 0 1 10 3"/><path d="M8 1l2 2-2 2"/>',   // rotate one step clockwise — not redo / refresh
    'scale':         '<rect x="2.5" y="8.5" width="5" height="5" rx="1"/><path d="M2.5 6V3.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10"/>',   // Scale: the size of a content — not fit-view
    'bring-forward': '<path d="M5 9.5H3.5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V5"/><rect x="6.5" y="6.5" width="7" height="7" rx="1"'+F+'/>',   // the selection (filled) in front
    'send-backward': '<rect x="2.5" y="2.5" width="7" height="7" rx="1"/><path d="M11 6.5h1.5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V11H11z"'+F+'/>',   // the selection (filled) behind
    'detach':        '<rect x="2.5" y="7.5" width="6" height="6" rx="1"/><path d="M10.5 5.5 14 2M10.5 2H14v3.5"/>',   // Detach: off the grid — the cell left empty
    'attach':        '<rect x="2.5" y="7.5" width="6" height="6" rx="1"'+F+'/><path d="M14 2 10.5 5.5M10.5 2v3.5H14"/>',   // Back to the grid: into a cell — the cell filled
    'fvs-asset-add': '<rect x="2.5" y="2.5" width="5" height="5" rx="1"/><rect x="8.5" y="8.5" width="5" height="5" rx="1"/><path d="M11 2v4.5M8.75 4.25h4.5"/>',   // Save as asset: these cells as a pattern, to the Library's Assets
    'fvs-span-one':  '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M5.83 3.5V8H1.5"/>',   // Cells › One cell
    'fvs-span-fit':  '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M5.83 3.5V8M10.17 3.5V8H1.5"/>',   // Cells › In proportion
    'fvs-span-all':  '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M5.83 3.5v9M10.17 3.5v9M1.5 8h13"/>',   // Cells › Its grid size
  };
  var SIZES = { xs: 1, sm: 1, md: 1, lg: 1, xl: 1 };

  function inner(name) { return REG[name]; }
  function get(name, o) {
    var d = REG[name];
    if (d == null) { if (global.console) console.warn('Organica.icons: unknown icon "' + name + '"'); return ''; }
    o = o || {};
    var cls = 'ico' + (SIZES[o.size] ? ' ico--' + o.size : '') + (o.cls ? ' ' + o.cls : '');
    var label = o.label ? ' role="img" aria-label="' + String(o.label).replace(/"/g, '&quot;') + '"' : ' aria-hidden="true"';
    return '<svg class="' + cls + '" data-icon="' + name + '" viewBox="0 0 16 16"' + label + '>' + d + '</svg>';
  }
  function register(name, markup) { REG[name] = markup; return Organica.icons; }
  function mount(root) {
    (root || document).querySelectorAll('i[data-icon], span[data-icon]').forEach(function (el) {
      var t = document.createElement('template');
      t.innerHTML = get(el.getAttribute('data-icon'), { size: el.getAttribute('data-size'), cls: el.getAttribute('class') || '' });
      if (t.content.firstChild) el.replaceWith(t.content.firstChild);
    });
  }
  Organica.icons = { get: get, inner: inner, register: register, mount: mount, names: function () { return Object.keys(REG); }, has: function (n) { return n in REG; } };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mount(); });
    else mount();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = REG;
})(typeof window !== 'undefined' ? window : globalThis);
