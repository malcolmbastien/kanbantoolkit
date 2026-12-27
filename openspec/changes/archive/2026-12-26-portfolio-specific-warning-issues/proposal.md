# Proposal

## Why

The Objectives rail already carries each objective's health, progress and done count, so repeating
Health and Progress tiles in the focused detail panel wastes its space. The rail was also missing
the done-of-total detail and carried a redundant **Mapped initiatives** line on every entry.
Expanded rollups named only counts ("1 card below...") when the specific issues with warnings can
be named and linked directly.

## What Changes

- Remove the Health and Progress tiles from the focused objective detail; keep only the compact
  rolled-up warning callout when the work is at risk or on watch.
- Put the done count (`1 of 11 done`) on each Objectives rail entry and remove its
  **Mapped initiatives** line.
- Expand each initiative rollup to list the specific issues named by health rules, each with its
  warning labels, a title link that opens the issue, board origin, and an **Open in board** link;
  keep whole-subtree findings without a specific issue as a summary line.
- Add `initiativeWarningReading` in `src/domain/portfolio.ts`, unit tests, browser coverage, guides,
  AGENTS and the spec; archive and validate.

Out of scope: changing health rules, mapping behaviour, the rail/focused-detail layout or the
mapped-initiative row ordering.
