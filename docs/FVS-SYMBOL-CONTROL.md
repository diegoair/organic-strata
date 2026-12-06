# FVS Symbol — more control over what sits in it (plan)

*Status: §1 Front / back planned Dec 1, 2026 (Diego: "Sì, scrivi il piano"); Q1–Q5 answered and built Dec 1, 2026 (`docs/FVS.md` §6f); Q2 (Suggest by place) to be tried by hand before it stays. §2 Fit and Clip per selection built Dec 1, 2026 (`docs/FVS.md` §6g).
§3 Detach from the grid analysed and planned Dec 1, 2026 (model B, the SVG through the Photo engine — Diego); Q1–Q6 answered as proposed Dec 1, 2026; step 1 (Detach / Back to the grid) and step 2 (the handle) and step 3 (photo / SVG layers) built Dec 1, 2026 (`docs/FVS.md` §6h).*

The backlog item has three asks. This file plans them one at a time; each section is self-contained.

---

## 1. Front / back in a Symbol

### Why

Where the contents of two Symbol cells overlap (Overlap above 0, a Fixed or Cover cell with Clip to cell off, a Scale
above 1, a span), the cell that comes later in reading order is always on top. Diego wants to choose which one is in
front, per cell or for the selection — as Component Edit already allows inside a Component.

### What exists (Dec 1, 2026)

| Piece | Where | What it does today |
|---|---|---|
| Symbol drawing order | `engine/09-symbol-render.js` `buildSymbolItems` (:392) | items in cell index order (reading order); the SVG and the canvas draw them in that order. |
| Paper under (default Blend) | same file, pass 1 / pass 2 | every Paper first, then every ink: a later cell's Paper never covers an earlier cell's ink. |
| Layers across the Symbol | same file, `layerPasses` → `across` | a Component with layers and no Overlap look: layer 1 of every cell, then layer 2 of every cell… |
| Blend → Multiply | `symbolLook`, `inkLayer` | each content multiplied onto the page: the order changes nothing. |
| Shared cells | `shareComponentGridCells`, `Drawn by` First / Last | a small cell two aligned Components cover is drawn once, chosen by index. |
| Cell order in a Component | `18-step-boards.js` `ceOrder` (:931), `syncCeOrderUI` (:941); `engine/04-appearance.js` `drawRank` / `drawOrder` | `cell.z` (higher on top, 0 = stored as nothing); Bring forward / Send backward, ⌥↑ / ⌥↓; several picked keep their order among themselves and all go over (under) the others; a locked cell does not move; one undo step. An own order turns the Component's shared-tile shortcut off (`05-render-component.js:700`). |
| The order row in the Symbol panel | `11-symbol-ui.js` `componentCellPropsHTML` (:548) | present in the in-context cell panel, **hidden** there (`11-symbol-edit.js:232`). |
| Picking a cell | `bindSymbolCanvasSelection`, `e.target.closest('[data-cell-index]')` | the element under the pointer: whatever is painted on top gets the click. |
| Suggest | `engine/10-suggest.js` `cellsFromCand` (:398) | rebuilds each free cell from a choice; a new cell has no `z`, a cell copied from the Symbol's own content (`tpl`) carries that content's fields. |
| Grid change | `engine/08-symbol-grid.js` `carrySymbolCells` (:396) | the new cells take the old ones as a repeating motif (whole cells copied). |

### Owner decisions (Diego, Dec 1, 2026 — D1–D4 answered as proposed)

- **D1 — Paper under keeps its meaning.** Front / back orders the inks; a Component's Paper stays under every ink. For a
  Paper that covers too, Blend → Normal (each content's Paper right under its own ink). A one-line hint says so.
- **D2 — Own order wins over layers.** When any cell has an own order, the Symbol draws cell by cell (each cell's layers
  together) instead of layer by layer across the Symbol — as a Component's own order turns its shared tiles off.
- **D3 — Multiply: the buttons are disabled**, with the reason in the hint (the order changes nothing there).
- **D4 — The buttons are always shown** in the Selection section; each is disabled when the selection is already over
  (under) every other cell, as in Component Edit.

### The design

**Data.** `cell.z` on a Symbol cell, with Component Edit's rules: an integer, higher on top, 0 stored as nothing (the
key deleted), a locked cell keeps its own. A spanning block's order is its first cell's (the cell that carries the
Component); covered cells never carry one. It is saved with the Symbol (`fvs-symbol-work@<pid>`, library entries), goes
through Undo (cells are snapshotted whole), into the Figure (the Symbol's cells travel as they are) and into the export.

**Drawing.** `buildSymbolItems` sorts its items by `(z, index)` — a stable sort — before Overlap growth and shared
cells. Nothing else changes in the drawers: the SVG and the canvas both walk `items`. With no `z` anywhere the order
is the index order, so every drawing without an own order stays **byte-identical** (regression baselines unchanged).
- `across` (D2): `passes && !look && !anyZ`.
- Shared cells (`Drawn by` First / Last) keep reading the index — `z` changes who is painted on top, not who owns a
  shared small cell. (Open question Q1.)
- Picking follows for free: the topmost painted cell is the one under the pointer.

**The control.** In the Symbol step's **Selection** section, in the **Transform** group (`#sel-transform`), after the
existing rows: a `row-btns` with **Bring forward** · **Send backward** (`mini-btn`, `aria-keyshortcuts` Alt+ArrowUp /
Alt+ArrowDown), the same words, behaviour and keys as Component Edit. One shared function for both steps — move
`ceOrder`'s core (`orderCells(cells, picked, d)`) into the engine and call it from both, so the two can never drift.
- ⌥↑ / ⌥↓ on the Symbol canvas when cells are selected and no overlay is open (the Symbol has no Alt+Arrow binding today).
- Disabled states: nothing selected · the selection already over (under) every other cell · Blend → Multiply (D3).
- Hint under the row, one line, only where it applies: Multiply → why the order does nothing; Paper under → that the
  Paper stays under (D1). Markup and copy in the brief below.
- Edit in context (hard mode): the row is hidden, as today; the soft mode (a selected Element / Component) shows it.

**Suggest.** `cellsFromCand` keeps the order **by place**: a rebuilt cell takes `prevCells[i].z` (the order belongs to the
position, not to the content), and a `tpl` copy drops the template cell's own `z` first. (Open question Q2.)

**Grid change.** `carrySymbolCells` copies whole cells, so the order repeats with the motif — accepted as is.

### Order of work — one local commit

1. Engine: `orderCells` shared helper (from `ceOrder`), the stable `(z, index)` sort in `buildSymbolItems`, `anyZ` in
   `across`; `cellsFromCand` by place. Component Edit calls the shared helper (its test must still pass unchanged).
2. UI: the order row in `#sel-transform`, ⌥↑ / ⌥↓, disabled states, the hint. CONSULT brief first (below), REVIEW
   before committing, `python3 scripts/ds-audit.py --diff` clean.
3. Tests: `scripts/test-fvs-symbol-order.mjs` (new, in `test-fvs.mjs` + the pre-commit hook for Symbol paths):
   - two overlapping cells (Overlap 40 %): the later one on top; Bring forward on the earlier → it is on top in the SVG
     **and** in the PNG (pixel probe), and a click there selects it;
   - several picked keep their order among themselves; a locked cell does not move; one undo step;
   - Multiply → both buttons disabled; Paper under → the Paper stays under (probe);
   - a layered Component: with no `z` the drawing is byte-identical to today; with a `z` it is drawn cell by cell;
   - save → reload → the order is there; the Figure draws it; Suggest keeps it by place;
   - Component Edit's order suite unchanged.
   Then `scripts/test-fvs.sh` (regression baselines must not move).
4. Docs: `docs/FVS.md` §6 (Symbol cell order), this file's status, the design-system DOCUMENT pass (UI-COPY rows, ledger).

### Risks

- **Byte-identity**: the sort must be stable and must not touch a Symbol with no `z` — guarded by the regression suite.
- **Layered Components** look different once any cell has an order (D2): intended, but visible; the hint does not cover
  it — the change shows only on Symbols that use the new control.
- **Spans**: the block is placed from its first cell; a `z` written on a covered cell (by a Select all) must be ignored —
  `orderCells` skips covered cells.

### Open questions for Diego — answered Dec 1, 2026

Diego: Q1 ok · Q2 ok, **try it first** (build it, then check by hand before it stays) · Q3 keep the words **and add the
up / down arrows** (`arrow-up` / `arrow-down` from `shared/icons.js` before each label) · Q4 ok · Q5 ok.


- **Q1 — Shared cells.** With `Drawn by` First / Last, should "first / last" follow the new order instead of the reading
  order? *Proposed: no for now — Shared cells is a separate rule about who owns a small cell.*
- **Q2 — Suggest.** The order stays with the **place** (proposed) or travels with the **content** that lands there?
- **Q3 — Bring to front / Send to back.** Component Edit's buttons already jump over (under) every other cell, so
  "forward / backward" behave as "to front / to back". Keep the Component's words for both steps (proposed), or rename
  in both? (A rename is a glossary change — `docs/UI-COPY.md`.)

- **Q4 — Blend → Shared cells** (from the consult): the buttons enabled, no hint — the order sorts the overlaps that
  are not shared; Drawn by keeps the index (Q1). *Proposed.*
- **Q5 — Blend → Normal**: no hint (the later one covers, Paper and ink). *Proposed.*

### Design-system brief (CONSULT, Dec 1, 2026)

- **Row**: as Component Edit's (`componentCellPropsHTML`, `11-symbol-ui.js:548`) — `<div class="row-btns" id="row-sel-order">`,
  two `<button type="button" class="mini-btn">` with `aria-keyshortcuts="Alt+ArrowUp"` / `"Alt+ArrowDown"`, no
  `aria-label` (the text is the name). At the end of `#sel-transform`, before the **Look** sub-label.
- **Disabled**: the native `disabled` attribute, as `syncCeOrderUI` (no `aria-disabled`, the row never hidden — D4).
  ⌥↑ / ⌥↓ do nothing while the matching button is disabled (Alt+Arrow is free; Alt+drag pans the board).
- **Hint**: `<p class="org-panel__hint" id="sel-order-hint" hidden></p>` right under the row (the
  `cellprop-color-hint` pattern) — **not** `panel-hint` (a stray local class). Both buttons carry
  `aria-describedby="sel-order-hint"`, so a disabled button still says why.
- **Copy** (UI-COPY row "A cell's Move and order", Decided Oct 26, 2026):
  - buttons **Bring forward** · **Send backward**;
  - Multiply: *With Blend Multiply the order changes nothing: every ink shows through.*
  - Paper under: *With Paper under, every Paper stays under every ink. For a Paper that covers, choose Normal.*
  - shortcut list: *Symbol: bring forward / send backward* (after the *Component Edit:* entry);
  - never *Order*, *Z*, *Raise / Lower*, *Send back* (rejected in that row).
- **Q3, advice**: keep the Decided names in both steps; *Bring to front / Send to back* only later, as separate actions
  if a step-by-step order is ever wanted.
- **DOCUMENT after shipping**: D1–D4 into `docs/DESIGN-DECISIONS.md`, Q1–Q5 as open, the UI-COPY row extended to the Symbol.

### Groundwork for §3 (Detach from the grid)

A detached Element / Component will need a place in the same stack. With `z` as the Symbol's one ordering key, a free
layer later joins it (it gets a `z` too) instead of a second, parallel order.

---

## 2. Fit and Clip to cell per cell or per selection

*Planned Dec 1, 2026 (Diego: "Sì, scrivi il piano" — Q1–Q4 answered as proposed); Q5–Q7 answered as proposed ("Sì, costruisci") and built the same day — `docs/FVS.md` §6g.*

### Why

Diego (Nov 30, 2026): *"Voglio poter decidere il clip to cell individuale o sulla selezione, quindi funziona su tutto solo se
seleziono tutto. lo stesso per stretch, fixed etc etc"*. Fit, Anchor and Clip to cell act on the selected cells; on the whole
Symbol only when everything is selected (⌘A).

### What exists (Dec 1, 2026)

| Piece | Where | What it does today |
|---|---|---|
| Fit (Contain · Stretch · Cover · Repeat · Fixed size · Match cell) | floatbar `#btn-symbol-fit-all-*`; `08-symbol-grid.js` `applyFitToAllCells`, `syncFitAnchorUI`; data `cell.fitMode` (+ `fixedSize`, `coverAxis`) | already per cell in the data; the buttons write the **selection**, or **every cell when nothing is selected** (`fitTargetIndices`, `engine/08-symbol-grid.js:454`; `fitTargetWrite`, `08-symbol-grid.js:414`); the `aria-label` names the target (*Cover · 3 selected cells* / *· all cells*). |
| Anchor | floatbar `#btn-symbol-anchor` + flyout; `applyAnchorToAllCells`; `cell.anchorX/Y` | the same target rule as Fit. |
| Clip to cell | floatbar View group `#btn-symbol-view-clip` (`data-view="clip"`), `12-shell.js` `syncSymbolViewUI`; `state.symbolClipEnabled` | **one switch for the whole Symbol**: saved with it (`clipEnabled`), in the export, in the Figure (`first.clip`, `engine/13-figure-engine.js:160`, `engine/16-figure-eval.js:130, 186`); on by default on a new polygon grid (`clipByDefaultForShape`); turned off when Overlap goes above 0 (`onSymbolOverlapInput`). |
| Clip in the drawing | `engine/09-symbol-render.js` — SVG `symbolSVGFromItems` (:556 bleed, :703 clip path), canvas `drawSymbolCanvas` (:760 bleed, :766 clip) | one `bleed` for every cell: clipped, each content is drawn a hair past its cell and the clip (pushed out twice that) stops it, so neighbours never leave a seam; unclipped, true size. A cut span block (`region.cut`) always clips. |
| Overlays that read the clip | `engine/11-symbol-ui.js` `buildOverflowOutlineSVG` (:320, off when clipped), the Cover outline (:350, on when clipped); `11-symbol-ui.js:707` the overflow note | per Symbol today. |

### Owner decisions (Diego, Dec 1, 2026 — Q1–Q4 as proposed)

- **Q1 — No selection: Fit, Anchor and Clip to cell are off**, their label saying why (*Select cells — ⌘A selects all*). ⌘A
  makes them act on every cell.
- **Q2 — The Symbol's value stays, as the hidden default**: a cell with no own `clip` follows `state.symbolClipEnabled`
  (saved Symbols, the Figure, the polygon default all unchanged — byte-identical drawings). No migration.
- **Q3 — Overlap above 0 turns off only the default**; a cell whose Clip was switched on by hand keeps it.
- **Q4 — The control stays in the floatbar** (the View group's Clip to cell), following the selection; no new panel row.

### The design

**Fit and Anchor (Q1).** `fitTargetIndices` returns the selection only — `[]` with nothing selected. `syncFitAnchorUI`
already turns every button off with no targets (`nothing`); its reason becomes *Select cells — ⌘A selects all* (copy:
CONSULT) instead of *— nothing to fit (empty)* when the grid has cells but no selection. `fitTargetWrite` writes the
selection only (`applyToAllCells` leaves this path). Cell properties' own Fit / Anchor already act on the selection.

**Clip to cell (Q2–Q4).**
- Data: `cell.clip` — `true` / `false`, absent = the Symbol's `state.symbolClipEnabled`. One reader:
  `cellClips(cell, it) = (cell.clip ?? state.symbolClipEnabled) || (it.region && it.region.cut)` in the engine, used
  everywhere the drawing reads `state.symbolClipEnabled` today.
- Drawing: the bleed becomes per item — `bleedOf(it) = cellClips(…) ? symbolBleed(F) : 0` — in both drawers (the SVG's
  clip path and `nestedBleed`, the canvas's `enter`). With no `cell.clip` anywhere every value is the one it is today
  (regression baselines must not move).
- The button: target = the selection (Q1); pressed when every target clips, `aria-pressed="mixed"` when some do; a press
  writes `clip: !allClip` on the targets (`applyToSelection`). Off with no selection. It reads and writes the cells only —
  the hidden Symbol value is set by nothing in the UI any more (new grid: `clipByDefaultForShape`; a saved Symbol: its
  `clipEnabled`).
- Overlap (Q3): `onSymbolOverlapInput` keeps turning the default off; cells with `clip: true` keep it. With Overlap > 0
  and some cells clipped, a one-line note in Overlap & blend says so (copy: CONSULT).
- Overlays: `buildOverflowOutlineSVG` skips the cells that clip, the Cover outline shows on the cells that clip;
  `cellOverflowInfo` / the overflow note read the cell.
- Saved Symbol, board, Figure: `cell.clip` travels with the cells (saved as they are; the Figure's Symbol snapshot copies
  them); `clipEnabled` stays saved as the default. `carrySymbolCells` copies whole cells, so it repeats with the motif.
- Undo: a settled edit, as every cell write.

### Order of work — two local commits

1. **Fit and Anchor on the selection only** (small): `fitTargetIndices`, the labels, `fitTargetWrite`; update the suites
   that press a Fit button with nothing selected (`test-fvs-symbol-*`, boards, regression's UI cases if any — find them
   with a grep for `btn-symbol-fit-all`).
2. **Clip per cell** (medium): `cellClips` / `bleedOf` in `engine/09-symbol-render.js`, the overlays, the floatbar button
   (pressed / mixed / off), Overlap's note; CONSULT brief first, REVIEW before committing, `ds-audit --diff` clean.
3. Test `scripts/test-fvs-symbol-clip.mjs` (new, in `test-fvs.mjs` + the pre-commit hook):
   - nothing selected → Fit, Anchor, Clip off, with the reason; ⌘A → on, writing every cell;
   - Clip on two of four overlapping cells (Overlap 40 %): those two stop at their cell (pixel probe, SVG and PNG), the
     others spill; the button reads mixed on a selection of one clipped + one not;
   - a Symbol with no `cell.clip`: SVG byte-identical, the regression baseline unchanged;
   - Overlap above 0: the default goes off, a cell clipped by hand keeps it;
   - save → reload, the Figure draws it, Undo takes it back.
   Then `scripts/test-fvs.sh`.
4. Docs: `docs/FVS.md` §6 (Fit / Clip targets), this file's status, the DS DOCUMENT pass.

### Risks

- **Seams**: a clipped cell next to an unclipped one — the clipped one overdraws a hair, the other is true size; check by
  eye on square and polygon grids, both themes' export PNG.
- **Habit**: with nothing selected the Fit buttons used to act on every cell; now they are off. The label says why, and
  ⌘A is one key.
- **Tests** that relied on "no selection = all cells" need a ⌘A first.

### Open questions for Diego — answered Dec 1, 2026 (*"Sì, costruisci"*: Q5–Q7 as proposed)

- **Q5 — The Fit / Anchor / Clip state with nothing selected**: off and showing nothing pressed (proposed), or off but
  showing what most cells have?
- **Q6 — Clip's mixed look** (from the consult): `aria-pressed="mixed"` is right, but the shared floatbar styles only
  `"true"`, so mixed looks unpressed. *Proposed*: `.org-floatbar__btn[aria-pressed="mixed"] > svg { opacity: 1 }` — the
  full glyph, no wash: between off (glyph at 0.6) and on (the wash); no new token; a `#floatbar` entry in
  `/design-system/`. A shared-component change — Diego's. Alternatives: a glyph swap (as Anchor's dash), or none.
- **Q7 — Figure Compose and Component Edit** have the same Fit / Anchor buttons with "nothing selected = every cell"
  (`17-figure-graph.js:1822`, `18-step-boards.js:994`). Follow the selection-only rule too (*proposed*: yes, one rule for
  one button) or keep theirs?

### Design-system brief (CONSULT, Dec 1, 2026)

- **Labels with nothing selected** — the existing form, name then ` — reason`, and no `· all cells` (it would name a
  target the button no longer has): *‹Fit name› — select cells first (⌘A selects every cell)*, *Anchor — select cells
  first (⌘A selects every cell)*, *Clip to cell — select cells first (⌘A selects every cell)* ("Select cells first" and
  "select every cell" exist already: `17-figure-graph.js:1662`, `12-shell.js:183`). A selection of empty cells keeps
  *Cover · 2 selected cells — nothing to fit (empty)*.
- **Mixed**: `aria-pressed="mixed"`; a press from mixed turns every target on (`!allClip`). Look: Q6. Not the `.is-stale`
  dot (it means "settings changed").
- **Overlap note**: `<p class="panel-note">` in Overlap & blend, hidden otherwise — *Clip to cell is on for 2 cells —
  Overlap stops at their edge* (*1 cell* for one).
- **DOCUMENT after shipping**: UI-COPY:90 (Clip to cell is no longer a whole-Symbol view toggle), the ledger.

---

## 3. Detach from the grid — free layers

### Why

Everything in a Symbol sits in a grid cell. Diego wants to take an Element, a Component or a selection off the grid and
place it freely — move, size, turn, recolour, over or under the grid — and to bring an **SVG of his own** onto the Symbol
the same way (Dec 1, 2026: *"il livello libero serve solo per definire quando e dove posizionarlo, scalarlo, ruotarlo,
cambiare palette o metterlo sopra la griglia"*). A full-sheet SVG background is already the Paper's Photo (§ below).

### What exists (Dec 1, 2026)

| Piece | Where | What it does today |
|---|---|---|
| The cells | `state.symbolCells`, one per grid place (`engine/00-core.js:71`) | every reader keys on the index: selection (`symbolSelection`), panels, `z`, Undo, Suggest, Zones, the Figure's rules. |
| Drawing | `engine/09-symbol-render.js` `buildSymbolItems` (:392) | each item placed from its cell's centre (`resolveGridCells`), then `withCellOrder` sorts by `z`. |
| Saving | board work (`18-step-boards.js:1094`), library entry (`engine/11-symbol-ui.js:376`), Undo (the board snapshot), Figure sealed level (`engine/13-figure-engine.js:144`), Figure eval (`engine/16-figure-eval.js:129`), `.fvs` file | each copies the **whole cells array** — a field inside a cell travels everywhere; a field beside it must be added to each by hand. |
| Length = grid | `defaultSymbolCells` (`engine/08-symbol-grid.js:152`), `carrySymbolCells` (:400), Suggest `cellsFromCand` (`engine/10-suggest.js:398`), Zones / Figure rules, ⌘A, the Figure's slot checks (`engine/14-figure-ui.js:68`) | ~11 places assume one cell per place. |
| Pointer on the sheet | `11-symbol-ui.js` mousedown / mouseup (:400–470) | a press selects, a drag draws a marquee, a double press edits in context; the rail drags content into a cell. No move / size / turn handle anywhere in FVS or `shared/`. |
| Photo / SVG | `04-appearance.js` `usePhotoFile` (:106), `PHOTO_STORE` (`fvs-photo`); `engine/04-appearance.js` `photoPlan` (:336), `photoImageTag` (:415), `paintPhotoCanvas` (:423), `photoSelfContained` (:439) | an uploaded SVG (≤ 2 MB) is kept as it is, drawn through an `<img>` (no script runs), placed in exports as a `<defs>` child with scripts and `on…` stripped and ids prefixed. **Normal** keeps its own colours (vector in the export), **Tone** / **Dither** redraw it with the Palette (Dither = vector paths, one per ink → plates). Used by the Element Photo and the Paper Photo. |

### The design — model B: free layers at the tail of the cells

- **A free layer is a cell after the grid's places** (`index ≥ grid count`), with `free: { x, y, w, h, rotation }` —
  **fractions of the Symbol's frame** (x, y = centre, 0..1; w, h = size), so it follows the Symbol to another format, a
  Figure, a social size. Every other field is a cell's: `source` (seed / component / photo), `color`, flips, `z`,
  `appearancePatch`, `colourway`, `lock`… Because it is in the same array, saving, Undo, the Figure's sealed level, the
  `.fvs` file, the selection, the panels and front / back carry it with no new code.
- **Three kinds of content**:
  1. **Element** (a saved Element, a pose, an Upload SVG made into a shape — `useSvgAsSeed`): one ink, follows the
     Palette and Colour by, plates per ink — as in a cell.
  2. **Component**: as in a cell (its own inks, Recolour).
  3. **Photo / SVG** — **new source `photo`**, reusing the Photo engine whole: the file goes into `fvs-photo` as today;
     the layer keeps the photo keys (`photoId`, Look Normal · Tone · Dither, Contrast, Dot size, Algorithm). *Normal* =
     its own colours, *Tone* / *Dither* = **change Palette** (Dither stays vector and makes plates). No new sanitiser,
     no new limit: those of the Paper photo.
- **Over or under**: the one order `z` (§1, groundwork). A new free layer goes on top; Send backward past every cell puts
  it under the grid. The Symbol's Paper (and a Paper Photo) stays under everything.
- **Drawing**: `buildSymbolItems` gets a branch for `cell.free` — the centre and box from `free` × the frame instead of
  the grid; Fit and Clip to cell do not apply (no cell — the buttons are off for it, with the reason); Overlap's growth
  does not apply; the frame margin clips it as today. Then `withCellOrder` sorts it in with the cells.
- **Places that count cells** keep the tail apart: `defaultSymbolCells` / `carrySymbolCells` (a grid change keeps the
  free layers as they are, after the new cells — never repeated as a motif), Suggest (rebuilds the grid's cells only),
  Zones and the Figure's rules (grid places only), the Figure's slot checks (count the grid places), Shared cells and
  the span layout (grid only). One helper, `gridCount()`, used by all of them.
- **Commands** (Selection section + floatbar, DS CONSULT for the words): **Detach** (the selected cells' contents leave
  their cells — which become empty and stay fillable — and become free layers where they were, keeping size and turn;
  several detached together keep their arrangement), **Back to the grid** (each free layer into the nearest empty cell,
  its own cell first if still empty), **Add photo or SVG…** (a file → a free layer on top, centred, half the sheet).
  The rail drop on the sheet outside any cell (or with ⌥) adds a free layer there.
- **The handle** — a new component: the selected free layers' box with move (drag inside), size (corners; ⇧ keeps the
  proportion, ⌥ from the centre), turn (outside a corner; ⇧ snaps 15°), arrows nudge (⇧ ×10). A drag that starts on a
  selected free layer moves it; elsewhere it stays the marquee. One Undo step per gesture (the settled edit).
- **Panel**: the cell panel for a free layer shows X · Y · W · H · Rotation (sliders + numbers, in % of the sheet) instead
  of Fit / Anchor / Padding; a `photo` layer also shows the Photo controls (Look, Contrast, Dot size…, Replace).
- **Exports**: SVG / PNG / plates / Figma follow `symbolSVGFromItems` / `drawSymbolCanvas`; a `photo` layer goes through
  `photoSelfContained` (the raster notice when Normal / Tone is a photo). A Figure draws its Symbol's free layers with it;
  the Figure's rules do not touch them.

### Decisions from the consult (Diego, Dec 1, 2026)

- **Term: "Free layer"** on screen (a second meaning for *layer*, next to an Element's layers — on the record in the
  ledger); `free` in the code.
- **Commands: "Detach"** and **"Back to the grid"**, in the Selection section only (no floatbar copies, no new icons).
- **The handle turns from zones just outside the corners** (as in Figma): a rotate cursor, new to the system (step 2).
- Defaults taken from the consult: Delete removes an emptied free layer; ⌘A selects free layers too; a spanning, Repeat or
  Match cell Component detaches as the Component itself, contained in its box; Width / Height stretch (⇧ on the handle
  keeps the proportion); ⌥ (resize from the centre) is read during the drag only, since ⌥ at press pans the board; a
  photo layer's Dot size is measured against the sheet.
- **Built**: the turn is the cell's own `rotation` (not `free.rotation`), so Flip, the order and every reader of a cell's
  turn work unchanged; `free` = `{ x, y, w, h, from }` (`from` = the cell it left, for Back to the grid).

### Order of work — three local commits

1. **Model + drawing + Detach / Back to the grid** for Element and Component: the `free` branch, `gridCount()` in the
   ~11 places, the commands, the panel's X / Y / W / H / Rotation. Test `scripts/test-fvs-symbol-free.mjs`: detach keeps
   the look byte-for-byte (same place, same size); a grid change, Suggest, Zones and a Figure rule leave free layers
   untouched; save → reload, Undo, the Figure's sealed level and the `.fvs` file carry them; `z` over / under; ⌘A.
2. **The handle** (DS CONSULT first): move / size / turn, keys, Undo per gesture; the marquee unchanged elsewhere.
3. **Photo / SVG layers**: source `photo`, *Add photo or SVG…*, the Photo controls in the panel, Normal / Tone / Dither,
   exports and plates; test the SVG kept vector in the export and Dither's plates per ink.

### Risks

- A place that counts cells and is missed: free layers repeated by a grid change or overwritten by Suggest. The test
  checks every one of the ~11.
- An old FVS build (another tab, a cached page) loading a Symbol with free layers reads them as extra cells with no
  place (`centers[i]` missing → not drawn) — nothing is lost, they just don't show until reloaded.
- A large SVG in many Symbols: the file is stored once in `fvs-photo` (the layer keeps the id), as the Paper photo.

### Open questions for Diego — answered Dec 1, 2026 (*"Tutte come proposto"*)

- **Q1 — Detach moves, not copies** (the cell is left empty). *Proposed*: yes; a copy is Duplicate after it.
- **Q2 — Coordinates in fractions of the sheet** (follow a format change). *Proposed*: yes — the alternative, fixed
  units, keeps a size in mm across formats.
- **Q3 — Back to the grid**: the nearest empty cell, its own first. Or only its own cell?
- **Q4 — Fit / Clip / Overlap** do not apply to a free layer (off with the reason). *Proposed*: yes.
- **Q5 — Words**: Detach · Back to the grid · Add photo or SVG… · Free layer (the glossary term) — for the DS agent and you.
- **Q6 — Order**: Element / Component first, Photo / SVG third (as above), or the SVG first?

### A Tape layer (masking tape, Phase 3 — Dec 5, 2026)

A free layer of its own kind, beside the photo: `source: 'tape'`, `free: {x, y, w, h}` (the whole sheet when added),
`z` on top, and `tape` = the Pattern keys with the masking-tape keys (`patType · patSpacing · patWeight · patAngle ·
patAmp · patPeriod · patPhase · patIrreg · patSeed · patOx · patOy · patCut`, engine/03-tape.js). It draws no ink: it cuts
its lines out of everything drawn before it (lower `z` — the cells, the free layers, their Papers and casts) down to the
Symbol's Paper, so a Paper › Gradient shows through. **Cut out** turns it round: the box is the hole and the lines keep
what is under them. Brought in front of it, a cell or a layer is drawn whole.
- **Mode** (Dec 6, 2026 — O-147…O-150): `tape.mode` = `cut` (above, the default) · `cutout` (Cut out) · `ink` — the
  lines drawn in a Palette ink over what is under it, no mask (`tapeInkSVG`, clipped to its box; the ink by index,
  `tape.ink`, `tapeInk` → the last ink when unset, so a Palette edit, a colourway and Plates follow); a cell's Paper
  drawn after an Ink tape goes over its lines. `tapeMode(t)` reads an old `patCut: true` as Cut out; a pick still writes
  `patCut` for older readers. UI: the segment **Cut · Cut out · Ink** (`#seg-sel-tape-mode`, `.seg-ctrl--fit`) replaces the
  Cut out switch, the **Ink** row (`#sel-sel-tape-ink`, `syncInkOptions`) shows in Ink mode only, the hint follows the
  mode (`TAPE_HINT`). In the Tape template an Ink tape's lines are *Lines to paint* (`data-tape="fill"`). Multiply: later (O-150).
- **Engine**: `buildSymbolItems` → `{type: 'tape', …}`; `symbolSVGFromItems` wraps what is drawn so far in one
  `<g mask>` (`tapeMaskSVG`), a later cell's Paper goes on top of it; layer-by-layer passes across the Symbol are off
  while a Tape layer is there (cell by cell, so the tape knows what is below it). `tapeFrame`: 100 = the box's shorter
  side, one scale, so the strips never stretch on a wide box. No canvas twin: `drawSymbolCanvas` skips it and the PNG (and
  the Print PNG) is drawn from the SVG when `symbolHasTape()`, as Interlace's.
- **UI**: floatbar **Add tape** (icon `role-pattern`, after Add photo or SVG…) → *Added on top of the Symbol.*; the
  Selection's **Tape** group (`#sel-free-tape`, prefix `sel-tape`, the Element's Pattern rows and words + Mode / Ink); it
  stays a free layer (*Tape stays a free layer: it has no cell to go back to.*).
- **Its controls open with it** (Dec 6, 2026): selecting a Tape (or any free layer) opens the Selection at once, scrolled into view, its pill named *Tape*; a click on a Tape already selected reopens it.
- **Tape template** (Dec 6, 2026): Export › Tape template cuts its strips (or, Cut out, the box minus the lines) to the
  sheet — docs/FVS.md §8.
- **Test**: `scripts/test-fvs-tape.mjs` (the Symbol checks at its end).

## 4. Colours in context — the Palette of what a cell holds (O-117)

*Built Dec 2, 2026 — `docs/FVS.md` §6e "Colours in context".*

### Why

Diego (Dec 2, 2026), three stories:
1. change the colour, Gradient and Shadow of one Element or Component inside the Symbol;
2. decide whether that is for this cell only or for all its cells;
3. select a group of cells and change the colours of what they hold.

### Owner decisions (Diego, Dec 2, 2026)

- **The colours go into the library, like a shape edit**: they follow the shape's path in every session (Element in
  context → `‹name› ′` on Done; Element cells selected → their copies; a Component → `‹name› ′` for the Apply to cells).
- **A mixed selection gets one strip for all**, by slot: colour n in place of each cell's colour n.
- O-116 later; O-118 as built that morning (Keep own colours on by default), amended the same day: new Symbols start off (§6).

### The design

- *Amended the same day (Diego: the column identical to the Element step's)*: no section of its own — the Palette section
  (`#palette-section`) shows the content's colours where the Element step has it, after Layers · Shape · Look & place;
  Colour by and Paper (the Symbol's) step back; the Layers are whole in context and in Component Edit's Edit shape….
- (first build) `#cell-palette` (title *Palette*, hint = the content's name or *‹n› cells*), a second `Organica.paletteKit.strip`
  with `min = max` = the content's number of colours; it replaces the old `#cell-shade` (ink 1 only).
- `cell.colorsSet: true` on every cell coloured here — it wins over Colour by and Keep own colours; listed in
  `CONTENT_FIELDS`, so copy / paste / Zones keep it.
  Only a real change sets it (Dec 2, 2026): an Element cell whose colours and shading come back to what it drew
  before the session returns to the cell as it was, flag gone — so it keeps following Keep own colours later.
- A Component cell's `colourway` may carry `shades` (the mixed session's while it lasts).
- The reset follows Keep own colours (DS consult): *Use its own colours* / *Use their own colours*, or *Use the
  Symbol’s colours* when it is off.
- No Paper in the strip this round.
- **Undo** (Diego, Dec 2, 2026 — *"aggiungi l'Undo per i colori in contesto"*): while a session lasts (an Element or a
  Component in context, Element cells bound, a mixed selection), every colour change is a step — the strip, its
  Gradient / Shadow, *Use the Symbol’s colours* / *Use its own colours*. ⌘Z or the Symbol's Undo button
  (`#btn-board-undo-symbol`, on while a step is there) takes the colours back as they were before it, and the strip
  follows; a burst (changes closer than 0.5 s, a picker dragged) is one step. Only the colours go back: the cells' colour
  fields (`ownColors`, `ownShades`, `ownPaper`, `color`, `colorsSet`, `colourway`), the Component's working copy colours
  and the session's own; a shape edit made since stays. When the session ends its steps go, and its result is one step of
  the Symbol's Undo as before (a settled edit). `11-symbol-edit.js` `pushColourStep` / `cellColourUndo`; ⌘Z with no
  colour step in context stays held until the session ends, as before.

## 5. Overlap & blend per selection (Dec 2, 2026)

Diego: *"Quando nessuna cella è selezionata funziona su tutto il symbol, quando una o piú celle sono selezionate solo sulle
celle e elements o components selezionati."* Built the same day (DS CONSULT + REVIEW); `docs/FVS.md` §6g.

- Data: `cell.overlap` (0–100) and `cell.blend` (`under` · `normal` · `multiply`), absent = the Symbol's
  (`state.symbolOverlap`), so a Symbol without them draws byte-identical. Not content fields (as `clip`): Zones and a
  content swap keep the cell's own; Detach drops them.
- Engine: `cellOverlap(cell)`, `overlapGrowth(cell)` (per item in `buildSymbolItems`), `cellLook(cell, look)` read per item
  by `symbolSVGFromItems` and `drawSymbolCanvas`; a cell with a look of its own is drawn cell by cell (its layer passes not
  spread across the Symbol), the others as before.
- Panel (`syncOverlapSection`, called from `syncFitAnchorUI` on every selection change): hint *‹n› selected cells*,
  *Mixed* (readout, `aria-valuetext`, the select's hidden option; aligned cells left out of the count), *Use the Symbol’s overlap & blend*; why a control is off in `#symbol-overlap-why` (`aria-describedby`).
- Whole Symbol only: Shared cells and Drawn by (disabled / hidden with a selection; under Shared cells a cell's own Blend
  waits — the cell stays in the shared lattice), Overlap on aligned Components (range disabled when every target is one).
- Clip: Overlap above 0 on the selection sets `clip: false` only on cells with no `clip` of their own while the Symbol's
  default clips (marked `clipByOverlap`); `clip: true` set by hand stays, and the note counts those cells. The reset gives
  those cells their Clip back (Diego, Dec 2, 2026: *Sì, rimetti il Clip*); Clip to cell pressed by hand drops the mark.
- Test `scripts/test-fvs-symbol-overlap-selection.mjs` (17), in `test-fvs.sh` and the pre-commit hook.

## 6. A new content takes the Symbol's colours; *Use its own colours* keeps its own (Dec 2, 2026)

Diego: *"quando importo un nuovo contenuto devo poter scegliere che colore prendere: tutti quelli del symbol di default e
quelli della element o component se voglio"* — answered *"Sì, fai 1, 2 e 3 col doppio clic"*:

1. **A new Symbol starts with Keep own colours off** (amends O-118): `18-step-boards.js` marks every Symbol made from now
   on (New symbol, a Project's first) `work.slotDefault`; the Palette it follows until changed on the Symbol step (the
   edited Element's) takes `colorRule.contents: 'slot'` (`slotPalette`). Symbols saved before carry no mark and draw as
   they did. `state.symbolSlotDefault` mirrors the edited Symbol's mark.
2. **Use its own colours** (`#btn-cell-palette-own`; *Use their own colours* for several cells), in context, shown only
   with Keep own colours off, under *Use the Symbol’s colours*: the cells keep their Element's colours, shading and Paper
   (`ownOf`: the library Element's, else what the cell holds) or their Component's (its library colours), marked
   `colorsSet`. An Element in context: the edited cell and Apply to's targets; several Element cells: each; a mixed
   selection: Elements as above, Components their own entry.
3. **On import nothing is asked**: a dropped content takes the Symbol's colours (and drops a `colorsSet` it carried); the
   double press + the button keeps its own.

Test `scripts/test-fvs-symbol-cell-colour.mjs` (40).
