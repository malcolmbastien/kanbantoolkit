# Proposal

## Why

An initiative belongs to the initiatives flow, but dragging one over a cards workflow left the
normal hand cursor showing. The destination silently refused the drop without saying so through
the pointer.

## What Changes

- While an initiative is in the air over a cards workflow, every point in that workflow shows the
  no-drop cursor, including its cards.
- The cards workflow carries `data-drop-refusal` during the overlap and clears it when the pointer
  leaves or the gesture ends.
- Releasing over a cards workflow announces the refusal and leaves the initiative in place.

Out of scope: allowing an initiative into a cards flow, changing section or cell drag rules, or
altering card drags.

## Capabilities

### Modified Capabilities

- `board-model`: a cards workflow shows the no-drop cursor when an initiative is dragged over it.
