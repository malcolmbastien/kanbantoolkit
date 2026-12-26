# Proposal

## Why

The 1px surface band inside the selected card's indigo frame read as an extra inner hairline. With
the 3px type cap taking the frame's indigo, the surface band is no longer needed to cover it.

## What Changes

- Remove the inner surface band from the selected card's overlay shadow, leaving the indigo frame.
- Keep the faint indigo wash, deeper shadow and frame-indigo cap beneath.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: selection semantics, multi-select outlines, drop targets and card contents.

## Capabilities

### Modified Capabilities

- `board-model`: a selected card's indigo frame has no inner surface hairline.
