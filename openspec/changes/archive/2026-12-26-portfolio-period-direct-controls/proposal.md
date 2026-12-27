# Proposal

## Why

The portfolio's editing surface still surprised readers: it showed an objective commitment cap
("3 of 5 this period") even though objectives have no cap, repeated a second "Initiatives mapping
here" heading under the card's Initiatives header, and left period creation/selection/deletion
reachable only by entering Edit objectives even though the read summary already offered Edit
period.

## What Changes

- Remove the objective commitment limit and over-limit warning from the period toolbar.
- Show each objective card in Edit objectives with one Initiatives heading and its mapped detail
  rows beneath it, with no second mapping heading.
- Manage periods directly from the read-mode period summary: a period picker when there are
  several, New period, Edit period, and Delete period when no objective is committed for it; also
  offer New period when the portfolio has no periods yet.
- Update browser/spec coverage, guides and AGENTS; archive the change and run targeted checks.

Out of scope: changing objectives' draft Save/Cancel behaviour or the read-mode mapping flow.
