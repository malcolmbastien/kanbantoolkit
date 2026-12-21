# Proposal

## Why

- The card said **Waiting on 1** while the dependency workflow below showed two linked
  dependencies and the Connections lens drew two red strings: one to live work and one to a
  completed dependency in the Done column. Resolved work should not read as a current wait.

## What Changes

- The **Dependencies from other boards** workflow lists only live waits: a crossing dependency
  enters only while its derived state is open (neither the external dependent work nor the
  dependent card here is Done). A card's dependency count already follows this rule.
- Remove the **Done** column from the dependency workflow; its three live stages are Backlog,
  Not Started and In Progress. A dependency done column cannot contain a live wait.
- Resolved links leave the workflow card and its connector. The link and its resolved state stay
  in the card's **Relationships** drawer.
- When no live crossing link remains, the dependency workflow is not drawn.

Out of scope: dependency state derivation, links stored on cards, Relationships history, and
on-board dependency connectors remain as they are.

## Capabilities

### Modified Capabilities

- `dependencies`: the dependency workflow shows only live waits and omits resolved entries and
  their connectors.
- `board-model`: the dependency workflow has three live columns (no Done column), including at
  Mini.

## Impact

- `src/domain/boundary.ts`, `src/components/BoundaryWorkflow.tsx`,
  `src/components/ConnectionsLinks.tsx`, `src/domain/connections.ts`
- `src/domain/boundary.test.ts`, `e2e/boundary.spec.ts`, `e2e/detail.spec.ts`, `e2e/flows.spec.ts`
- `docs/reading-a-board.md`
