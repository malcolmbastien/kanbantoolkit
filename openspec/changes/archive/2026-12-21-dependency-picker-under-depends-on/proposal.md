# Proposal

## Why

- In the Relationships tab's **Dependencies** section, the **Add a dependency** picker sat below
  both directions, so adding the common "this item waits on" link was separated from **Depends on**.

## What Changes

- Move **Add a dependency** directly beneath **Depends on** and its rows, before **Waiting on
  this**. The read-only **Waiting on this** group and the dependency note stay below.

Out of scope: dependency rules, picker candidates, labels, link removal or the Waiting on this
direction.

## Capabilities

### Modified Capabilities

- `dependencies`: Add a dependency sits under Depends on in Relationships.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`
