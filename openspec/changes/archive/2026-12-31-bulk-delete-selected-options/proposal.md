# Proposal

## Why

The bulk action bar offered Delete for delivery cards but hid it when discovery options were
selected, leaving no permanent delete option in the multi-selection control.

## What Changes

- Show **Delete** in the bulk bar's **File** group for every selection, cards and discovery options.
- Confirm with the matching item noun and permanently remove the selection.
- Keep single-option drawer and card menu filing to **Discard** only.

## Capabilities

### Modified Capabilities

- `discovery-flow`: multi-selected options can be permanently deleted from the bulk bar.
- `board-model`: the bulk bar's File group always offers Delete.

## Out of Scope

- Delete on a single discovery option's drawer More menu or card menu.
