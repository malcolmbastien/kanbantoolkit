# Proposal

## Why

At Summary a wide initiative's title row started 2px from the top of the card, so a selected card's
2px inset indigo frame touched the Initiative label and its cards count.

## What Changes

- A wide initiative's Summary title row uses 4px top padding, so the 2px selected inset frame
  clears its label and content while the Summary keeps its compact height.
- Regular Summary cards, Full initiatives, the title-to-label spacing and the compact footer are
  unchanged.

Out of scope: Full layout, card content, selection framing elsewhere and stage colours.
