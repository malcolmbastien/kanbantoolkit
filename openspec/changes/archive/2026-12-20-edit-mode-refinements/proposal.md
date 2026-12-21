# Proposal

## Why

After the two-control lane editor landed, a few edit-mode details read wrong: the primary
structural control sat second, **Remove lane** looked like an ordinary menu row, edit-mode lane
headers sat a few pixels high, and the amber edit-mode badge at the far left still said "unsaved
changes".

## What Changes

- **Layout options** stands before **Column properties** in the lane edit pair: Edit layout is a
  structural mode, and the settings gear stays last.
- An enabled **Remove lane** menu item wears the rose danger treatment, with a muted rose disabled
  state that keeps its refusal reason.
- Edit-mode lane headers drop their extra bottom padding so their names and controls stay centred
  and at the same height as outside Edit layout; WIP bands stay flush with the top edge.
- The amber edit-mode badge reads **edit mode** (no "unsaved changes") and sits in the middle of
  the wide secondary bar between the create actions and the right-hand controls.

Out of scope: changing which actions a lane offers, drag and drop, and the card/column model.

## Capabilities

### Modified Capabilities

- `board-model`: lane control order, danger treatment for removal, edit-mode header alignment and
  the edit-mode status badge.

## Impact

- `src/components/LaneCtl.tsx`, `src/components/board/LaneBox.tsx`,
  `src/components/BoardSummary.tsx`, `src/components/BoardView.tsx`
- `e2e/design.spec.ts`, `e2e/topbar.spec.ts`
- `docs/using.md`, `AGENTS.md`
