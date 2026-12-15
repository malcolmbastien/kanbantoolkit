# Proposal

## Why

Compact rows truncate everything to one line, so a reader has to open the card to learn its type, parent, people or why a warning is there. Mini tiles already answer those questions on hover and focus with the shared reading layer; Compact rows should offer the same reading.

## What Changes

- Compact rows of cards and external dependencies open the same hover/focus reading layer as Mini tiles.
- The reading stays a layer: `pointer-events-none`, `aria-hidden`, closes on leave, blur, press, scroll and resize, and does not change the row's height.

## Capabilities

### Modified Capabilities

- `card-alerts`: the Compact detail requirement also names the hover/focus reading layer.
