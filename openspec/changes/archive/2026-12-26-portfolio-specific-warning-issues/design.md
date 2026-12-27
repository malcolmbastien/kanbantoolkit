# Design

## Rail and focused detail split

`data-objective-rail-item` shows title, health pill, progress bar/percent and `N of M done`
(`No mapped work` when unserved). The rail's old `Mapped initiatives <count>` line is removed; the
mapped count remains in the focused detail's `Mapped initiatives (N)` heading. The focused detail
renders `ObjectiveWarning` only for `atRisk`/`watch` rows: the warning callout naming serving
initiatives and rules. No Health or Progress tiles are drawn in the focused detail.

## Specific issue links in the rollup

`initiativeWarningReading(health, itemsById)` groups findings that name items by their issue,
attaching each rule's warning label and tone; findings with no item (`stale`, own-date warnings)
stay as general summary lines. Each issue row in the expanded rollup shows warning chips, a title
button (`data-card-id`) that opens the issue in its origin board context, its origin board name,
and an **Open in board** button that calls `selectBoard` for that board. A row with no findings
still says **No rolled-up issues.**
