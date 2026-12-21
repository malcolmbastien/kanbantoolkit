# Proposal

## Why

- A nested initiative (or a card with a parent) cannot map an objective directly. Its Relationships
  tab still showed an empty **Strategic impact** section with a paragraph explaining the rule,
  which cluttered the sidebar without saying anything useful.
- The objective a card or initiative actually inherits was only a row inside **Rolls up to**,
  where it read like one more link in the chain rather than the strategic outcome the work serves.

## What Changes

- Replace **Strategic impact** with a dedicated **Objective** section at the top of Relationships.
- A root initiative keeps its editable objective picker, key results and objective progress.
- A card or nested initiative with an inherited objective reads that objective as a prominent
  indigo target card with its period and portfolio board, clickable to open the objective.
- A nested initiative with no mapped ancestor gets no Objective section at all.
- **Rolls up to** lists only the parent chain, dropping the duplicated objective row, and is
  omitted when the item has no parent.

Out of scope: allowing an objective to be a decomposition parent, changing attribution rules, or
changing who may map an objective.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: Relationships leads with the connected objective; nested items show no
  empty Strategic impact notice.

## Impact

- `src/components/ItemHierarchySections.tsx`, `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`
- `docs/reading-a-board.md`, `docs/board-types.md`, `docs/using.md`, `AGENTS.md`
