# Proposal

## Why

An objective carried a lifecycle status (Draft, Active, Archived, Cancelled) that drove no rule,
filter or derivation. Whether an objective is current, upcoming or past is already read from its
period, and its completeness comes from the work below, so the stored status was a second,
editable answer that could contradict the period.

## What Changes

- Remove `Objective.status` and the `ObjectiveStatus` vocabulary from the domain model, seed and
  fixture data, persisted migrations (v48 strips stored statuses), API validation/read/write and
  the SQLite `objectives` table (migration 0070 drops the column).
- Remove the read-mode status chip and the Edit objectives Status picker; editing again shows only
  objective name, description and key results.
- Update tests, guides, AGENTS and the spec; archive and validate.

Out of scope: period phase and time readings, rollup/health, objective attribution or editing
other fields.
