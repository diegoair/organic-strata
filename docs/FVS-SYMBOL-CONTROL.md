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
