# FVS Symbol — more control over what sits in it (plan)

*Status: §1 Front / back planned Dec 1, 2026 (Diego: "Sì, scrivi il piano"); Q1–Q5 answered and built Dec 1, 2026 (`docs/FVS.md` §6f); Q2 (Suggest by place) to be tried by hand before it stays. §2 Fit and Clip per selection and
§3 Detach from the grid are still "to analyse first" (CLAUDE.md Backlog, Nov 30, 2026).*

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

### Open questions for Diego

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
