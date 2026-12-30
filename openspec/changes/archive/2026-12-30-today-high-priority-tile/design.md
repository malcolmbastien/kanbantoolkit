# Design

`todayReading` replaces its `openCards` stat with `highPriority`, counting open entries whose
`item.priority` is `urgent` or `high`. The `issueTypes` parameter is no longer needed because the
tile no longer distinguishes cards from initiatives.

`TodayView` replaces the `open` pulse filter with `high`, filters `openAssigned` by the same two
priorities, and renders the tile as **High Priority** with the `ChevronsUp` priority mark. The
existing **All issues** tile remains the full open-work view and the way back from any filter.
