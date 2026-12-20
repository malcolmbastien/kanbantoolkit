# Design

## One list, owned by health

`initiativeHealth` gains own flags with distinct keys — `ownBlocked`, `ownOverdue`,
`ownDueSoon`, `ownLateStart`, `ownDueBeforeTarget`, `ownDependents` — beside the existing below-work
flags. They are raised only for a live, non-done initiative and read the same rules as the card
surface: `isOverdue` / `dueState` / `lateStartDay` (`lateStartDay` uses the derived rollup bucket),
the shared `dueBeforeTargetWarning` in `due.ts`, and dependency links from this item.

The side drawer's warning section (`useItemWarnings`) now maps health flags directly instead of
appending a second set of own warnings, and filters `ownBlocked` from the warning count because the
blocked callout already states it under the title. The dashboard Health column already renders
`health.flags`, so it now shows the same list and level; `ownBlocked` is the one warning shown in
the drawer as the blocked callout rather than a warning chip.

`parentWarningRows` and `belowWarningRows` ignore own flags so a parent's own date/blocker/dependent
warnings never propagate to child cards. `BoardSummary` and `childSymbols` filter own flags from the
compact-card warning vocabulary, which already carries its own due/late-start/blocker marks.
