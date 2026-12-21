# Proposal

## Why

- In the card drawer's **Overview**, Priority and Type each took their own full-width row even
  though both are compact controls, making the properties card taller than it needs to be.

## What Changes

- Priority and Type share one row in the Overview properties grid, each taking one column beneath
  Status and Column. Their controls fill their half-column and stay inside the drawer on narrow
  screens.
- An archived card without the Column control keeps its Status row whole so Priority and Type
  still share the row beneath.

Out of scope: reducing or changing the fields, their options, or the rest of the Overview.

## Capabilities

### Modified Capabilities

- `board-model`: Overview places Priority and Type side by side.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`
