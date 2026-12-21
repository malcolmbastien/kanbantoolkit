# Proposal

## Why

- The **None** choice in Priority and Type dropdown menus carried a decorative dash or dot, so the
  absence of a value looked like a value with a mark instead of plain words.

## What Changes

- Remove the leading mark beside **None** in Priority and Type dropdown menus across the card
  drawer, card context menu (desktop flyout and phone sheet), and bulk triage menus. A selected
  **None** keeps its check mark.
- The drawer's Type control, when set to the built-in None type, is bare as well, matching the
  Priority control.

Out of scope: the dash drawn for None in filter lists, settings lists, template lists, and the
kind menu; no type, priority or link data changes.

## Capabilities

### Modified Capabilities

- `board-model`: None is bare in priority and type dropdown menus and remains a dash elsewhere.

## Impact

- `src/components/ItemPanel.tsx`, `src/components/CardMenu.tsx`, `src/components/BulkActions.tsx`
- `e2e/drawer.spec.ts`, `e2e/card-menu.spec.ts`, `e2e/multi-select.spec.ts`
