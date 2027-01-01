# Proposal

## Why

A wide initiative's decorative back sheet peeks below its selection frame when the card is
selected, and its tinted border shows around the lower rounded corners of the indigo outline. The
selection frame should sit cleanly on the card alone.

## What Changes

- Hide the stacked sheet beneath a wide initiative while it is the current single selection.
- Keep the stack visible when the card is not selected, including on hover.
- Cover the selected Full and Summary faces in component and browser tests, and update the guides
  and spec.

## Capabilities

### Modified Capabilities

- `board-model`: a selected wide initiative hides its stack under the selection frame.

## Out of Scope

- Unselected initiative stacks, hover motion, selection styling for regular cards, or Compact and
  Mini initiative shapes.
