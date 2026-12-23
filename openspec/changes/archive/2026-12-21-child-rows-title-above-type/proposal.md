# Proposal

## Why

- **Rolls up to** / **Roll up into** rows lead with the title and name the type or kind
  beneath it, while **Breaks down into** rows showed a coloured type badge to the left of the
  title. The two parts of Relationships read differently for the same facts.

## What Changes

- Render each direct child row with the title on top and its issue type and kind beneath it,
  matching the chain rows.
- Remove the leading type badge from child rows; keep the current-status badge at the right.

Out of scope: chain/objective rows, status badges, metadata, signals and open/remove actions.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: direct child rows present their title above their type and kind.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
