# Design

## Period replaces status

A period is the timing record (`start`/`end`), and `periodPhase` already tells a reader whether a
period is Past, Active or Upcoming. Objective completeness and health are derived from attributed
initiative work. No store action, filter, metric or server rule consumed `Objective.status`, so
the field is removed rather than hidden.

## Compatibility

- Browser persisted state bumps `PERSIST_VERSION` to 48 and drops `status` from every objective
  in `migrateState` (including legacy v38 data).
- Server migration `0070_objective_status.sql` drops the `status` column from `objectives`.
- The workspace vocabulary API and export/import stop emitting `status`; old documents with an
  extra status field are validated into the new shape without it.
