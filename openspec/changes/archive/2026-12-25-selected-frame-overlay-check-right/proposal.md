# Proposal

## Why

The selected card's inset frame sat underneath the card's opaque header and footer bands, so those
bands cut it off. The selection check also led the header in flow, shifting the type icon and label.

## What Changes

- Draw the selected card's indigo frame and wash as an overlay above the header, body and footer.
- Place the small indigo check in the header's right cluster ahead of the status and priority marks,
  so the type icon, label and marks stay where they were.
- Keep the surface gap and indigo-tinted shadow.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: selection semantics, multi-select, focus and drop-target treatments.

## Capabilities

### Modified Capabilities

- `board-model`: the selected-card frame overlays the full card and its check does not shift header
  elements.
