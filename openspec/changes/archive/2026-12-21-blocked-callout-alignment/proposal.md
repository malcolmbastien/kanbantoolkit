# Proposal

## Why

- In the card drawer, a blocked item with no reason put its **Blocked** label at the top of the
  callout while the taller **Unblock** button and ban mark sat lower, so the short callout read
  off-center.

## What Changes

- A no-reason **Blocked** callout vertically centers its ban mark, **Blocked** label and
  **Unblock** control on one line. A callout with a reason keeps its top-aligned heading and
  reason lines.

Out of scope: wording, visibility, warning counts or any blocked-state rule.

## Capabilities

### Modified Capabilities

- `card-alerts`: the drawer callout's no-reason contents share one vertical center line.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
