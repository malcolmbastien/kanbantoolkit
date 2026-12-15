# Proposal

## Why

The browser's native `title` tooltip on Compact rows overlaps and duplicates the card reading layer, making the hover reading harder to read.

## What Changes

- Compact card and boundary rows no longer set a native `title`; the reading is in the accessible name and the hover/focus reading layer.

## Capabilities

### Modified Capabilities

- `card-alerts`: a Compact row's reading is in its name and the shared reading layer, with no native tooltip.
