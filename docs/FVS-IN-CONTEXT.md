# FVS — Edit in context on the Symbol step (plan)

*Status: steps 1 (Element in context), 2 (Component in context) and 3 in part (Look: Style + Stroke width + Edit shape…) built Nov 30, 2026 — `docs/FVS.md` §6e. Open from step 3: per-cell Gradient & Shadow, Shape sliders without the mode (see E). Owner decisions are Diego's (Nov 30, 2026); O1–O8 answered as proposed.*

## Why

Today, to change an Element or a Component placed in a Symbol you go back to the Element or Component step, change
it, save it again and drop it into the cells again. Diego wants the Symbol to be the place where you compose **and**
adjust: surface edits right in the Symbol, a double-click to open what a cell holds and change it **in place**, with
the rest of the Symbol visible (greyed out) to judge how it sits, and every modified Element / Component kept
automatically.

## What exists (Nov 30, 2026)

| Piece | Where | What it does today |
|---|---|---|
| Cell selection | `fvs/js/11-symbol-ui.js` `bindSymbolCanvasSelection` (:391) | click selects, drag = marquee, ⌘/Shift toggles. **No double-click** on a Symbol cell. |
| Cell properties | `cellPropsHTML` (:576), `syncCellProps` (:719), `bindCellProps` (:795) | Span, Use Element / Default, Rotation, Flip, Fit (+ Repeat), Scale, Size, Colour, Padding, Lock — all on the **cell** (`patchCell`). |
| Element in a cell | `engine/15-export-library-view.js` `railPatch` (:161) | an **inline copy**: `seedParams` + `ownColors / ownShades / ownPaper / ownAppearance`; no library name kept. |
| Component in a cell | same, `{source:'component', componentName}`; drawn from `LIBRARY[name]` (`engine/09-symbol-render.js:416`) | a **live link by name**: change the library entry and every Symbol using it changes. |
| Edit in context, prior art | Component Edit: `06-component-ui.js` `editCellShape` (:497), `componentEditLiveBind` (:536), `exitComponentEditMode` (:112) | the Element panel becomes the picked cells' scratch pad (delegated `input`/`change` on `#panel` → `seedForSnapshot()` + `getElementAppearance()` into the cell); on exit the panel is put back to the real Element. |
| Saving an Element | `engine/04-appearance.js` `saveElementVariant` (:256) | explicit; a taken name gets `′`. |
| Saving a Component | `07-library.js` quick save (:165), Save all (:185), Replace (:152) | explicit; `uniqueLibraryName`. |
| Autosave | boards: `fvs-elements@<pid>` (400 ms), `fvs-symbol-work@<pid>` (600 ms + pagehide) | the boards only; library entries need a Save. |

## Owner decisions (Diego, Nov 30, 2026)

1. **Double-click a full cell** → edit what it holds **in the cell**, the rest of the Symbol greyed out.
2. **Double-click an empty cell** → the same mode, starting from a new Element — to see how a new shape sits in the
   Symbol. A single click keeps selecting.
3. **Auto-save**: an Element or Component modified in context is saved to the library automatically (no Save button).
4. **A Component edited in context** becomes a **new** library entry; every cell of **this Symbol** that used the old one
   switches to it; other Symbols keep the original.
   *Amended Dec 1, 2026 (Diego): **Apply to** — This cell (default) · Selection · Every use; only the chosen cells
   switch (`docs/FVS.md` §6e).*
5. **Quick edits in Cell properties** (no edit mode): **Style & stroke**, **Gradient & Shadow**, **Shape sliders** — on
   the cell's own copy, alongside today's Rotation / Flip / Fit / Scale / Colour / Padding (which stay).

## The design

### A. Edit in context — the mode (`state.symbolEdit`)

One new run-time state, `state.symbolEdit = { cellIndex, kind: 'element' | 'component', before, name, dirty }`, held
only while the mode is on (never saved with the board: a reload leaves the mode).

- **Enter**: `dblclick` (and Enter on a focused cell) in `bindSymbolCanvasSelection`. The double-clicked cell becomes
  the only selection; a cell with `locked` does not enter (a notice says why).
- **Look**: the sheet keeps drawing every cell; the others are dimmed (a class on the sheet + one CSS rule on the cells
  that are not the edited one — the dim value and motion from the design-system brief, both themes), the edited cell
  gets the edit outline. The rows/columns % labels and the selection dots hide while the mode is on.
- **Panel**: the right bar shows the panel the content needs (below); the step bar shows the mode's name and a
  **Done** control (placement per the DS brief).
- **Exit**: Esc, Done, a click on the sheet outside the cell, switching step, or opening another Project. Exit = save
  if dirty (C) + restore the panel (B) + redraw.
- **Undo**: the whole edit is one undo step on the Symbol (`pushUndo` once on the first change, so ⌘Z after leaving
  puts the cell back as it was; the auto-saved library entry stays — it is a new entry, nothing is lost).

### B. Element in context

Reuses Component Edit's pattern, not its code path (Component Edit edits a gallery candidate; this edits a Symbol
cell):

1. **Stash** the live Element panel: `before = { seed: seedForSnapshot(), app: getElementAppearance(), colors, shades }`
   — the panel *is* the active Element of the Element board, which autosaves from it (`snap()`), so the stash must be
   taken before anything loads and the board's `snap()` must be **suspended** while the mode is on
   (`rt.symbolEditing` checked in `18-step-boards.js` `snap` / `writeElements`). Without that the edit would overwrite
   the user's active Element. *(The single biggest risk of the feature — a test covers it.)*
2. **Load** the cell: `applyElementSnapshot(cell.seedParams, cell.ownAppearance || default)`; for an empty cell the
   current Element step default (`state.componentEditDefaultSeed` equivalent: the Element step's first-run seed).
3. **Show** the Element tier blocks (Shape + Look & place) inside the Symbol step, as `showCeBlock('element')` does,
   under a heading with the cell's content name.
4. **Live bind**: one delegated `input`/`change` listener on `#panel` (as `componentEditLiveBind`): while
   `state.symbolEdit.kind === 'element'`, write `seedForSnapshot()` + `getElementAppearance()` into the cell
   (`patchCell` on that one index, `source:'seed'`, keep its rotation / fit / colour), mark `dirty`, redraw the sheet
   only (`renderSymbolCanvasOnly`).
5. **Exit**: restore `before` into the panel, resume `snap()`.

### C. Auto-save to the library

- **Element** (dirty on exit): `saveElementVariant`-style save of the cell's seed + appearance + its own colours,
  name = the source name + `′` when the cell came from a named Element, else the next "Element n" (`uniqueLibraryName`
  rules). Because an Element cell is a copy, the cell itself already holds the edit; the save only keeps it in the
  library. **O1** below: should the cell remember the name it came from? (Today it does not — the plan adds
  `cell.elementName`, set by `railPatch` and by this save, so the next edit proposes `Arc ′′`… or `Arc 2`.)
- **Component** (dirty on exit): a new library entry (`uniqueLibraryName(old + ' ′')`), then every cell of the active
  Symbol with `componentName === old` is repointed to the new name in one pass. Other Symbols (other sheets, other
  Projects, saved Symbols) keep `old`.
- A toast: *Saved as ‹name›* (copy per the DS brief). No dialog.
- An unchanged edit saves nothing.

### D. Component in context

The cell holds a link to `LIBRARY[name]`; the mode needs that Component's own cells to edit:

1. Build a Component Edit **working copy** from the library entry (`state.componentEditCells` / grid / default seed,
   as `enterComponentEditMode` does from a candidate) — a shared helper extracted from `enterComponentEditMode` so
   both entries use it.
2. Draw the working copy **into the Symbol cell** (not in `#component-edit-frame`): the Symbol renderer gets an
   override for that one cell (`live.symbolEditComponent`), and the inner cells take clicks inside the edited cell
   (the hit layer: `data-cell-index` of the inner grid within the edited cell's box).
3. The panel shows Component Edit's Cell properties for the picked inner cells (`componentCellPropsHTML` — rotation,
   flip, move, order, **Edit shape…** → the Element panel as in B, nested one level).
4. Exit: if dirty, C (new entry + repoint this Symbol's cells); then the same teardown as `exitComponentEditMode`.

### E. Quick edits in Cell properties (no mode)

Three new groups in `cellPropsHTML` for the Symbol target, applied to every selected cell's **own copy**:

- **Style & stroke**: Fill / Stroke + stroke width → `cell.ownAppearance.style / strokeWidth` (an Element cell);
  on a Component cell they apply to the whole Component **as drawn in this cell** (`cell.appearanceOverride`, read by
  the Symbol renderer after the library entry) — the library entry does not change.
- **Gradient & Shadow**: the shared shade editor (`Organica.shadeEditor`) on the cell's ink → `cell.ownShades`.
- **Shape sliders**: the Shape section's sliders for the cell's seed type, built from the same slider definitions as
  the Element panel (not the Element panel itself), writing `cell.seedParams`. Element cells only; a mixed selection
  of different seed types shows the shared sliders only; a Component cell shows *Open the Component to change its
  shapes* (double-click).

E does not touch the library and does not auto-save (it is the cell's copy, saved with the board).

*Built (Nov 30, 2026): Style & stroke (as `cell.appearancePatch`, for Element and Component cells alike) + **Edit shape…**
into the mode. Not built, for Diego to decide: **Gradient & Shadow per cell** — the shading is stored per palette ink
(`state.inkShades`, hex → definition) and a cell only carries `ownShades` when it draws with its own inks, so a per-cell
shade needs a model change (a cell-level shade override read by the renderer) and a second shade editor in the panel;
**Shape sliders without the mode** — the Shape section is hand-written per seed type in `fvs/index.html`, so a second
copy in Cell properties means a data-driven slider definition first. Edit shape… gives both today, in the mode.*

## Order of work — three local commits

1. **Element in context** (A + B + C for Elements; double-click full and empty cell). Tests first:
   `scripts/test-fvs-symbol-in-context.mjs` — enter/exit, the active Element on the Element board is **unchanged**
   after an edit, the cell holds the edit, one library entry is added only when changed, Esc/Done/click-outside,
   undo, both themes screenshot.
2. **Component in context** (D + C for Components; the helper shared with Component Edit). Tests: repoint only the
   active Symbol's cells, other Symbols keep the old name, the library gains one entry, Component Edit on the
   Component step still passes `boards` and `regression`.
3. **Quick edits** (E). Tests: each group writes the cell's own copy only; SVG export = preview (as the repeat test).

Each step: `/ds consult` brief already taken (below) → build → `ds-audit --diff` → `/ds review` → the FVS suites
(`regression`, `selection`, `boards`, `brush`, the new test) → local commit. Then docs: `docs/FVS.md` new §6e *Edit in
context* + §5.6 (shared helper) + §7 (auto-save), `docs/UI-COPY.md`, ledger entry for decisions 1–5, CLAUDE.md
session note. Prod only on *porta in prod*.

## Risks

- **The active Element overwritten** (B.1) — the panel is shared; suspend `snap()` and restore on every exit path
  (incl. step switch, pagehide, Project change). Covered by test 1.
- **Library growth** — every in-context edit adds an entry. Mitigation: only when dirty; one entry per mode session
  (not per slider move). **O2** below.
- **Component cell hit-testing** inside a scaled / rotated / Repeat cell — first version: the mode draws the edited
  Component cell unrotated and at Contain fit while editing (a note says so), the real fit comes back on exit.
- **Figure**: Figures keep their own snapshots, so they are unaffected — stated in §6e.

## Open questions for Diego

- **O1** — an Element cell remembers the name of the Element it came from (`cell.elementName`), so its edit is saved as
  `Arc ′` rather than `Element 7`? *(proposed: yes)*
- **O2** — one auto-saved entry per edit session: re-entering the same cell and changing it again makes another entry
  (`Arc ′′`), or updates the one this session made (`Arc ′`) while it is used only here? *(proposed: update it while
  only this Symbol uses it, else a new one)*
- **O3** — Component in context: draw it unrotated at Contain while editing (simpler, clear hit targets), or edit it as
  it sits (rotation / Repeat included)? *(proposed: unrotated while editing)*
- **O4** — quick Style & stroke on a Component cell: allowed (an override drawn only in this cell), or Element cells
  only? *(proposed: allowed, as an override)*
- DS brief questions (dim value, Done placement, the mode's name) — filled in from the design-system consult below.

## Design-system brief (CONSULT, Nov 30, 2026)

- **Dim** — no token exists (`.is-dragging { opacity: 0.35 }` fvs.css:165 is a raw value). Dim with `opacity` on the
  other cells' groups, **not** a scrim (the sheet stays light in dark mode, a scrim would read differently per theme).
  Needs a new token → **O5**. Motion: `opacity var(--dur-base) var(--ease-out)` in, `var(--dur-fast)` out.
- **Edit outline** — reuse Component Edit's: `stroke: var(--ink)`, non-scaling, 3px (fvs.css:462). Not `--tool`
  (2.97:1 on the sheet), not `--guide` (the selection blue).
- **Done** — as Compose's Done: the Symbol's floatbar group swaps to an edit group with
  `.org-floatbar__btn--wide` **Done**, `aria-keyshortcuts="Escape"` (`fvs/index.html:201-203`). No pill on the sheet;
  the top steps bar stays navigation only.
- **Panel** — Shape (index.html:604) and Look & place (:1226) write the Element step's Element: they must point at a
  draft while the mode is on (B.1 above — the same finding). Gradient & Shadow in Cell properties (E): FVS mounts one
  `Organica.paletteKit.strip` (00-core.js:86) — a second shade editor in Cell properties is checked before step 3.
- **Copy** — no on-screen name for the mode ("Edit" is Component Edit; "Element Edit" was retired Oct 11). State line
  *‹name› · editing*, hint *Esc or click outside to finish*, button **Done**, toast *Saved to the library as ‹name›*
  (Component: *‹name› saved; this Symbol now uses it*). Cell properties: **Style** (*Fill · Stroke*), **Stroke width**,
  **Gradient**, **Shadow**; **Edit shape…** opens the mode too.
- **Ledger the plan amends** (a §2 row when it ships): 2026-10-11 *no Element Edit mode* (this brings a mode back, on the
  Symbol only — Diego's decision 1); 2026-10-28 *no Choose content on Symbol* (an empty cell's double-click is a second
  way to fill a cell — decision 2); the Oct 6 note *no "Saved as" notice* (04-appearance.js:305) → **O6**.

## Open questions from the consult

- **O5** — the dim: a new token (`--dim-opacity`, ≈ 0.3, the same in both themes), or no dim and only the outline?
  *(proposed: the token, 0.3)*
- **O6** — a toast on the auto-save, against the Oct 6 "no notice" note? *(proposed: yes — nothing else on screen
  shows that a library entry was made)*
- **O7** — the ′ copy: a plain new library entry, or a child that keeps following the original (the Oct 8 derived-node
  contract)? *(proposed: plain)*
- **O8** — double-click while the Brush is on: edit, or place? *(proposed: edit — the Brush places on a single click)*
