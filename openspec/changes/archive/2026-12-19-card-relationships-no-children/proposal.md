# Proposal

## Why

A card's **Relationships** tab rendered a **Breaks down into** section even though a card can
never have children: a parent must always be an initiative. The empty section told the reader to
add an initiative to something that cannot break down.

## What Changes

- Show **Breaks down into** only for initiatives in the drawer's Relationships tab. A card keeps
  its parent chain, dependencies and card mentions, but has no children section.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: only an initiative has a Breaks down into section; a card never does.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
