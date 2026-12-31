# Proposal

## Why

Pressing the Work map canvas dismissed the card drawer on pointer-down, while releasing it cleared
the map selection on click. One press produced two panel changes at different moments, which read
as unrelated actions.

## What Changes

- Leave all Work map selection and card-drawer changes to the completed click: pointer-down on the
  canvas changes neither panel.
- Clear the Work map selection and dismiss the card drawer together when an empty-canvas click
  completes.
- Any other click inside the Work map that is not a work-item open action dismisses the card drawer
  on that click; open actions keep switching or toggling the drawer on click.

## Capabilities

### Modified Capabilities

- `work-map`: Work map interactions complete on click rather than split across pointer-down and
  click.

## Out of Scope

- Non-Work-map board empty-ground dismissal or Work map open-action toggle behavior.
