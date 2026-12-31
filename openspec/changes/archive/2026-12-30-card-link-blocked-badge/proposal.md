# Proposal

## Why

On a Full card, a dependency link row names the linked item and its stage, but hides whether that
linked item is currently blocked. A reader must open every linked item to discover a blocker.

## What Changes

- Add a blocked reading to the derived `CardLink` (and its optional blocked reason) so card link
  rows know when the linked item is marked blocked.
- Show a small rose **Blocked** badge on each Full card link row whose linked item is blocked, with
  the blocked reason in its hover title; other rows remain unchanged.
- Update board-model/Card tests, browser coverage, guides and the `dependencies` capability spec.

## Capabilities

### Modified Capabilities

- `dependencies`: card-face dependency link rows show a Blocked badge for blocked linked items.

## Out of Scope

- Changing link ordering, stages, counters, navigation or editing rules.
- Showing blocked reasons as visible prose in the compact row.
