# Proposal

## Why

Portfolio objective cards showed small unmap buttons beside each mapped initiative, duplicating
the Parent selector that already changes or clears an initiative's objective in its side drawer.

## What Changes

- Portfolio objective cards keep **Map an initiative** but offer no control to remove a mapping.
- The mapped-initiative details in **Edit objectives** also lose their remove button.
- Changing or clearing an initiative's objective happens from the **Parent** selector in the side
  drawer, which keeps the existing attribution write and persistence.
- Update browser coverage, guides and the initiative-hierarchy spec.

Out of scope: the sidebar Parent selector and the objective mapping API routes.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: portfolio objectives map eligible initiatives directly, and unmapping
  happens in the side drawer's Parent selector.
