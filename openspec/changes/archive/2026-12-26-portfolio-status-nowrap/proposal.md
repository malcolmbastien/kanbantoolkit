# Proposal

## Why

A healthy on-track row read "On schedule · 0 issues", repeating a zero count that adds no
information. Stage badges were allowed to wrap inside their fixed column, which could split "In
Progress" onto two lines.

## What Changes

- Change the quiet on-track row status from `On schedule · 0 issues` to `On schedule`.
- Keep stage badges on one line with `whitespace-nowrap` and a column wide enough for the longest
  stage label.
- Update tests, guides, AGENTS and the spec; archive and validate.

Out of scope: warning counts, row ordering, expansion behaviour or the column alignment itself.
