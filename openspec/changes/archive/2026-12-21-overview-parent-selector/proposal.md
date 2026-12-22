# Proposal

## Why

- The chain's **Change parent** action crowded the immediate parent row next to its name, type
  and board link, and Relationships had no parent controls when there was no chain.
- The parent picker was a plain native list of initiative titles, while a separate **Choose an
  objective** dropdown lived in Relationships, splitting one hierarchy choice across two places.

## What Changes

- Remove **Change parent** and the separate **Parent** section from Relationships; the chain is
  read-only, with every ancestor row's board link aligned at the same right edge.
- Add a **Parent** field to Overview directly below Priority: a searchable dropdown listing all
  objectives and all initiatives, grouped and labelled with what each is (Objective · period ·
  board, or Initiative · kind · board), plus **No parent** to clear it.
- Choosing an objective sets a root initiative's objective; choosing an initiative sets its
  decomposition parent. Invalid choices stay listed but disabled with a clear reason (a card
  cannot serve an objective; a mapped root must choose No parent before picking an initiative).
- Remove the **Choose an objective** dropdown from Relationships; the objective row, chain, key
  results and progress remain.

Out of scope: hierarchy rules themselves, the card menu's **Set parent…**, and chain trail /
None-type presentation.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: Overview owns the unified Parent selector; Relationships is read-only;
  objective picker removed.

## Impact

- `src/components/ParentPicker.tsx`, `src/components/ItemPanel.tsx`,
  `src/components/ItemHierarchySections.tsx`, `src/App.tsx`
- `e2e/drawer.spec.ts`, `e2e/hierarchy.spec.ts`, `e2e/initiative.spec.ts`
- `docs/reading-a-board.md`, `docs/using.md`, `AGENTS.md`
