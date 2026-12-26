# Proposal

## Why

Cards already carry many marks, and the selected-card check added another element to the header
strip when the indigo frame, wash and shadow already make selection unmistakable.

## What Changes

- Remove the selected card's check marker so selection adds no element to the card.
- Keep the layered indigo frame, 1px surface band, faint wash, deeper shadow and frame-indigo cap.
- Stop forcing an empty header row for a selected typeless card with no header marks.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: selection rings, multi-select outlines, drop targets and other card marks.

## Capabilities

### Modified Capabilities

- `board-model`: a selected card adds no check marker or other header element.
