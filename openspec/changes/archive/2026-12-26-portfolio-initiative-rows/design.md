# Design

## Organizing by initiative

Each mapped initiative is a sibling row in one list. Stage order (`inProgress`, `notStarted`,
`backlog`, `done`) keeps a predictable scan, while the order is stable inside a stage so mapping
order is preserved. The row owns its stage badge, status reading and expandable rollup; no stage
header or count separates rows.

## Row reading

`objectiveInitiativeRows` in `src/domain/portfolio.ts` derives each row from the same rollup and
health readings the rail and objective cards use:

- Rolled-up findings (any health flags) → ``N issue(s) rolled up`` with risk/watch tone.
- Otherwise done → **Completed** plus the latest resolved leaf date when known.
- Otherwise no assignee → **Unassigned**.
- Otherwise not started → **Scheduled**; backlog → **In backlog**; in progress → **On schedule · 0
  issues**.

## Expansion

Rows start collapsed. Clicking the row (outside its title) or its chevron toggles the rollup
panel. The panel shows **Issue rollup (done of total done)**, the band and board origin, and each
health flag's `why` sentence. A row with no findings says **No rolled-up issues**. The title
button opens the item panel, and right-clicking the row opens the card menu; neither is swallowed
by expansion.
