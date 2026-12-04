# spec_id: eravos.2026-12-04-session · status: mapped (each line: built / rule / open / answered) · author: James Brooks
# His words, verbatim, 2026-12-04 (no per-message time recorded). The same list: docs/HIS-WORDS-MAP.md (N-X217 …) · the evidence
# register: docs/competence/ (R-2026-12-04-*) · still to do: docs/TODO-LEDGER.md (T-137 …).

## 1 — verbatim:
  > Clone the repository HorrisEllis/Nexus into this session.
  > Clone the repository HorrisEllis/Looking-Glass into this session.
  - DONE: both cloned read-only (Nexus bdbd2c57, Looking-Glass 985dd42).

## 2 — verbatim:
  > imagine looking glass being the ui. eravos v2 written in emerge. since its adaptive. what that would do.
  > all of the leverage you can think of use my framework.
  > look at warp 2.
  > ima saying what would it look like? like how would it compare to ableton or any other. checj
  > like what would it improve and what would that do downstrema
  > sure. like an adaptive and fluid agnostic and multidisciplanary canvas fir making canvas for making music tools.
  - ANSWERED, then written: docs/eravos-v2-emerge-looking-glass.md ADDENDUM 2026-12-04 — WARP 2 and adaptive .eg mapped into ERAVOS v2,
    the comparison with Ableton / Bitwig / Max / VCV, what each improvement leads to downstream, where it does not hold, EL3a / EL3b proposed.
  - CORRECTED: the coder first answered with SISO; WARP 2 replaces SISO (his Group 14 amendment) — the addendum uses WARP 2.
  - RULE (direction): v2 is "an adaptive and fluid agnostic and multidisciplanary canvas fir making canvas for making music tools".
  - OPEN: "canvas fir making canvas" read as "a canvas for making canvases" (his to confirm); EL3a / EL3b placement (his call). T-137.

## 3 — verbatim:
  > look at field
  > in the eravos
  - ANSWERED: ERAVOS's Field (tools/core/field) is a surface, not yet a field: nothing judges an edit; the live wires never call Compat.fit (only
    compat.js itself names it), so a wire that cannot carry anything is made anyway. WARP 2's field is built in Nexus (emerge/emerge/field: field,
    causal, warp, wave, synth, translate; compiled to JS in eg-build/). Proposed: every wire, Field edit and mutation proposed to it, compat as its
    constraints; Tension Field measured by wave.eg; the ui-field layout the same field; brought in as Emerge's compiled output.

## 4 — verbatim:
  > yes, ive been waiting until looking glass is done. and emerge and the pipeline
  - DECIDED (his): the field in ERAVOS waits for Looking Glass, Emerge and the pipeline — not built in v1's JS now. T-137 waits on them.
  - OPEN, not waiting: T-136 (Tension Field and Glitch connect and respond) is a v1 fault, fixable without the field — his call.

## 5 — verbatim:
  > and you merge and release?
  - ANSWERED: merged; no release (nothing in the app had changed since 0.2.47).

## 6 — verbatim (with two screenshots: "Starting ERAVOS Update…", then "ERAVOS Update did not start"):
  > just the updater wont run. it shows this now instead of closing after i click restart now. nothing in the background
  - BUILT 3.279: a launch that does not start is followed by the app folder's ERAVOS Update.exe, then the Setup itself; early exits named;
    update-launch.log. Release 0.2.48. His copy (0.2.46) still has the old updater: once, Run the installer myself (or the Setup from the release).

## 7 — verbatim:
  > also they need better catagories. I love the bassline tool but i want to be able to adjust it mode it.
  - OPEN: categories — a proposal (16 categories in signal order, every one of 79 tools once; two "Xenharmonic" and two "Voice & samples" today)
    and a preview were stopped by him ("stop."); not merged, not shown. Bassline "adjust it mode it": what to adjust, his words to come. T-138.

## 8 — verbatim:
  > field could be a editor for eravos. like imaging emerge as the envirement, the backend, looking glass is the canvas. each file is adaptable
  > like its already got kinds. yes add to the v2. also primitive and function bundles. like what if each pixel of each element was rendered.
  - WRITTEN: docs/eravos-v2-emerge-looking-glass.md ADDENDUM 2026-12-04 (2) — the Field as ERAVOS's editor (Emerge the backend, Looking Glass the
    canvas), primitive and function bundles (Pillar; components), every pixel of every element rendered (the coder's reading, his to confirm).

## 9 — verbatim:
  > i am trying to make each ui for each tool fluid and constrained in a constraint field. like the ui elements edges are constrains of the contraint field.
  - RULE (direction): each tool's UI is fluid and held by a constraint field; the elements' edges are the field's constraints.
  - WRITTEN: specs/eravos.ui-field.spec ADDENDUM 2026-12-04 (edges as variables and constraints; hard / soft; a layout is the point the field
    narrows to; what cannot fit folds, never overlaps). OPEN: a preview on one tool first (his rule). T-139.

## 10 — verbatim:
  > should we add that to looking glass? like looking glass could use a forked version of eravos for its ui editor
  > yes but i want each added scene? should we rename them fields.
  > like dynamic elements that structure but not shape
  > yes emerge already uses fields also. is that an issue?
  > it can open all eg files. they already use kinds.
  > i want it to open all kinds
  - DECIDED (his): scenes renamed fields (structure, not shape); the editor opens every kind; the Field from ERAVOS is Looking Glass's
    editor's reference, shared, not forked. WRITTEN in HorrisEllis/Looking-Glass: ADDENDUM-2026-12-04.md + LEDGER L-057 (PR #1, merged).
  - FOUND: Looking Glass is further than its README says — scenes are .eg box files (L-052), a UI builder runs (L-053, drag L-056), every change
    checked by the file's rules. "field" in Emerge: WARP 2's field and a UI field are one thing; a box's `fields` (box.eg) the one clash — "values"
    proposed, his call (box.eg is in Nexus).
