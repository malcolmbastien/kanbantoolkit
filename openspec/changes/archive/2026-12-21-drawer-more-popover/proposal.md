# Proposal

## Why

- Pressing **More** in the card drawer inserted an action block into the drawer header, pushing the
  card's identity, fields and tabs down and making the panel jump just to show four actions.

## What Changes

- **More** in the card drawer opens a small pop-up menu anchored to its trigger, listing the same
  actions it did before: Duplicate where offered, Archive/Discard/Restore by the item's state, and
  Delete. Unavailable actions keep their reason in the menu.
- Opening or closing the menu does not move the drawer's content.
- Escape closes the menu and returns focus to **More**, a click outside or scrolling closes it, and
  after choosing an action the menu closes before the action runs.

Out of scope: changing the actions themselves, permissions, confirmations or keyboard shortcuts of
the rest of the drawer.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer's More actions are an anchored pop-up menu that does not shift the drawer.

## Impact

- `src/components/item-panel/CardActionsMenu.tsx`, `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`, `e2e/archive.spec.ts`, `e2e/flows.spec.ts`,
  `e2e/phone/panels.spec.ts`, `e2e/phone/views.spec.ts`
- `docs/using.md`
