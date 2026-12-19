# Proposal

## Why

Three observations while using the card context menu:

- On a programme board, **Set parent…** dimmed every initiative in the linked bands, so a person on
  the board's own flow could not choose any visible initiative as a parent. The click path must
  accept every visible initiative the hierarchy rule allows.
- The wide context menu repeated **Select**, although Shift-click already starts a card selection.
- Right-clicking a card while **Set parent** or **Connect a card** was waiting for a choice opened
  the card menu over the pick, competing with the mode instead of keeping the board clear.

## What Changes

- A parent pick accepts every visible active initiative `canSetParent` allows, including across a
  programme board's own initiatives flow and its linked bands. The store rule still refuses a
  cycle, a mapped root, a card as parent and the current parent.
- Remove **Select** from the wide card context menu; Shift-click remains the way in. The touch menu
  sheet keeps **Select**, because a finger has no Shift.
- While a parent pick or child pick is active, opening the card context menu does nothing. It works
  again after choosing a target, Escape or Cancel.

## Capabilities

### Modified Capabilities

- `board-model`: the wide card menu omits Select and pick modes suppress it.
- `initiative-hierarchy`: Set parent may choose an initiative in a linked band on a programme
  board, and pick modes block the card menu until they end.

## Impact

- `src/components/BoardSummary.tsx`, `src/components/CardMenu.tsx`, `src/store.ts`
- `e2e/drawer.spec.ts`, `e2e/program.spec.ts`, `e2e/multi-select.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
