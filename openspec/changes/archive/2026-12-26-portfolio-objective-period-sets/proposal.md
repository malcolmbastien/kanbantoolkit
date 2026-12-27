# Proposal

## Why

Each quarter has its own set of priority objectives, so an objective belongs to exactly one period
and a period owns its objective set. The portfolio board was still showing every period's
objectives together under headings, and objectives could not be reassigned after creation.

## What Changes

- Keep `Objective.periodId` as a single-period link; no many-to-many join is introduced.
- Make the selected period drive the portfolio board: the period summary, **Portfolio at a glance**
  and the strategy map show only that period's objectives; the Edit objectives toolbar edits that
  same selected period's set, and the map drops per-period headings.
- In Edit objectives, give each objective card a **Period** picker to move it to another period and
  a **Copy to next period** action that creates a copy in the next chronological period with copied
  key results but no attribution.
- Update unit/browser coverage, guides, AGENTS and the initiative-hierarchy spec; archive and
  validate.

Out of scope: many-to-many objective-to-period assignments or duplicating attribution edges.
