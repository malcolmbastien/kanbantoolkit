# Proposal

## Why

Discovery and Delivery are the board's two main working surfaces, but in the wide top bar they
appear as two ordinary view tabs beside Dashboard, Timeline, Planning and Flow. That flat row
does not say that they are a related pair or that they are the primary views.

## What Changes

- Draw Discovery and Delivery together as one segmented toggle (`Primary board views`) at the
  head of the wide top bar's view row, ahead of the secondary views.
- Keep both as independently pressed view buttons with their existing names, shortcuts,
  permissions and active styling; the toggle changes presentation and grouping only.
- Leave the phone view bar unchanged and omit the toggle on a portfolio board, which has neither
  Discovery nor Delivery.

Out of scope: changing view semantics, URLs, transitions, the phone view bar, or secondary view
styling.

## Capabilities

### Modified Capabilities

- `discovery-flow`: the wide top bar groups Discovery and Delivery as the board's primary views.

## Impact

- `src/components/TopBar.tsx`, `e2e/topbar.spec.ts`
- `docs/using.md`, `AGENTS.md`
