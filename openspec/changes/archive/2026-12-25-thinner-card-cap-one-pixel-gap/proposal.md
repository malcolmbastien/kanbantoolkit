# Proposal

## Why

The selected card's wider 2px surface band read as an obvious white line. The 4px type cap also
meant a 1px surface gap could not cover it completely.

## What Changes

- Reduce the card type/kind header cap from 4px to 3px.
- Restore the selected card's 1px surface band inside its 3px indigo frame; with the 3px cap, the
  band clears the cap fully.
- Keep Compact's 4px left accent unchanged.
- Update tests, guides, AGENTS.md and the board-model spec; rename the cap requirement to 3px.

Out of scope: Compact accents, blocked Compact accents and selection semantics.

## Capabilities

### Modified Capabilities

- `board-model`: the card type header cap is 3px and the selected overlay uses a 1px surface band
  that still clears it.
