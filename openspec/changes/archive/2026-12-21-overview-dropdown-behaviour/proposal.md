# Proposal

## Why

- After removing the None glyph, the None label in Priority and Type menus sat left of the other
  option labels.
- Opening Priority then Type left both menus open; only Type dismissed Priority, so the drawer
  could show two active dropdowns at once when Priority was opened first.

## What Changes

- Keep a blank leading slot in the None row so its label aligns with every other option in the
  priority and type menus while drawing no mark.
- Make the Overview Priority and Type dropdowns mutually exclusive: opening one closes the other.
  Clicking outside or pressing Escape closes the open menu too.

Out of scope: changing the menu options, their values, or other panel menus.

## Capabilities

### Modified Capabilities

- `board-model`: Overview dropdown None alignment and single-open dropdown behaviour.

## Impact

- `src/components/ItemPanel.tsx`, `src/components/CardMenu.tsx`, `src/components/BulkActions.tsx`
- `e2e/drawer.spec.ts`
