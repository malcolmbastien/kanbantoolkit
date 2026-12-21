# Proposal

## Why

The compact parent card in the drawer's Overview sat below the main properties card, so the one
relationship above an item read after all its own controls.

## What Changes

- Move the compact **Parent** card above the main Overview properties card (and below any
  warnings that head the tab).
- The parent card keeps its behaviour: it names the parent and opens **Relationships**.

Out of scope: changing the fields, permissions or the Relationships tab.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: the drawer Overview puts the parent card above the main properties card.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `AGENTS.md`
