# Proposal

## Why

- The Objective row showed a target icon, title, period and board but never said the word
  “Objective”, so it was easy to read as another initiative.
- The **Rolls up to** chain rows named each initiative and its board but omitted what kind of
  item it is; the direct parent row already read “Initiative · Workstream”.
- **Progress below** prefixed its risk chips with a redundant **Needs attention** heading.

## What Changes

- The Objective row's meta line reads **Objective · <period>** before the portfolio board chip.
- Every chain row carries a second line with its issue type and kind, the same wording the
  direct parent row uses.
- The visible **Needs attention** heading is removed; the risk chips remain in their group with
  the same accessible name.

Out of scope: changing what is shown as an objective or a parent, or existing board/kind values.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: objective and chain rows name their kinds; risk chips carry no heading.

## Impact

- `src/components/ItemHierarchySections.tsx`, `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`, `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `docs/board-types.md`, `AGENTS.md`
