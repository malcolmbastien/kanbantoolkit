# Proposal

## Why

- The compact **Detail** button used the phone's bottom sheet on wide windows too, so its menu
  stretched across the whole board under the toolbar — a single full-width row with the checkmark
  at the far edge.
- A board-wide **Archive done** button duplicated the automatic week-long filing rule and the
  per-item Archive/Discard actions. The product can rely on those instead.

## What Changes

- On a wide window the compact **Detail** button opens a small anchored dropdown menu beside its
  trigger, with the four levels, their hints and the current tick. The phone keeps the detail
  sheet.
- Remove the **Archive done** button from the secondary bar and from the handheld Board actions
  sheet. Remove its store action too; automatic archiving and per-item archive/discard stay.

## Capabilities

### Modified Capabilities

- `board-model`: the compact Detail menu is an anchored popover on wide windows, not a full-width
  sheet; no bulk Archive done action is offered.
- `phone-layout`: the handheld Board actions sheet no longer lists Archive done.

## Impact

- `src/components/DetailDial.tsx`, `src/components/BoardView.tsx`, `src/components/Sheet.tsx`
  (sheets portal to the body so a container query cannot trap them), `src/store.ts`
- Store tests, Playwright topbar/toolbar tests, docs and guidance
