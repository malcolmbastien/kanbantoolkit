# Proposal

## Why

A saved external link sat on the left of the card footer among due-date and lane-age facts. It is
a reference rather than a warning, so it belongs on the right side of the footer beside the people
where a non-warning fact is expected.

## What Changes

- Move the external link chip to the right side of the footer band on regular Full cards and wide
  initiative cards, beside the people avatars.
- Keep due date, lane age, Done and warnings on the left.
- Leave Summary, Compact and Mini unchanged.
- Update unit/browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: changing link editing, validation, search matching or the drawer's fields.

## Capabilities

### Modified Capabilities

- `board-model`: a saved external link sits at the right of the card footer beside the people.
