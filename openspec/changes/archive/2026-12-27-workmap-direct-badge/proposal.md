# Proposal

## Why

The selected-person inspector rendered direct assignment to an initiative as a text row styled
like a card's work item. Direct assignment and cards are different relationships, and the full
sentence was wordy beside the work rows.

## What Changes

- Show direct assignment as a compact **Direct** badge in the initiative header row, with a
  tooltip explaining it.
- Keep the initiative's assigned live cards in the list beneath the header only; a direct-only
  initiative has no work rows.
- Update browser coverage, guides and the work-map spec.

Out of scope: map layout, card connections and initiative involvement lists.

## Capabilities

### Modified Capabilities

- `work-map`: direct assignment uses a header badge rather than a work-item row.
