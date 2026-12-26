# Proposal

## Why

Regular Full cards put assignee avatars in the body meta row above the footer, while Summary cards
and initiative cards put people in the footer band. That inconsistency made the same fact change
place between card types and densities.

## What Changes

- Move regular Full card avatars from the body meta row to the right side of the footer band, with
  due date, link, lane age and Done on the left.
- Keep tags and sub-task progress in the body meta row.
- Draw the footer when people are the only foot content, and draw no empty footer for tags/progress
  alone.
- Leave Summary, Compact and Mini unchanged; Summary already has people in its footer.
- Update unit/browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: card spacing, tag placement, status chips and the initiative footer.

## Capabilities

### Modified Capabilities

- `board-model`: regular Full cards put people in the footer band and keep only tags and progress in
  the meta row.
