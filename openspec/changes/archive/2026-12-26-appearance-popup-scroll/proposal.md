# Proposal

## Why

The appearance popup closed on any scroll event, including wheel and scrollbar movement inside its
own panel, and it was slightly too small to show its complete content without a scrollbar.

## What Changes

- Ignore scroll events originating inside the appearance popup while still closing it when the page
  or board scrolls outside; wheel inside the popup never chains to the board behind it.
- Enlarge the shared appearance popup to 216px wide with 28px swatches and clamp it within the
  viewport so its full Name/Colour/Icon content fits without an internal scrollbar at desktop
  heights; only a short viewport scrolls it internally.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: workflow controls, stored appearance values and other popovers.

## Capabilities

### Modified Capabilities

- `board-model`: appearance popups stay open on internal scroll and fit their content without a
  desktop scrollbar.
