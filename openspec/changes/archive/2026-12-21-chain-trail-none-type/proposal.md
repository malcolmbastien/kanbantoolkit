# Proposal

## Why

- The **Rolls up to** chain read as a plain list, without a visual cue that its rows are a
  parent-child path climbing toward the root.
- A current card whose type is the built-in None showed the word **None** beneath its title in
  that chain, where it read as another label rather than the absence of a type.

## What Changes

- Add a subtle upward trail to the ancestor chain rows: each row carries a muted upward chevron
  with rail segments linking consecutive rows (visual only, hidden from assistive technology).
- When the current item's type is None, leave its type line blank in the chain instead of printing
  None.

Out of scope: changing chain rows, clickable ancestors, board chips, or the None type elsewhere.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: the roll-up chain carries an upward trail and omits a None type on the current item.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`
