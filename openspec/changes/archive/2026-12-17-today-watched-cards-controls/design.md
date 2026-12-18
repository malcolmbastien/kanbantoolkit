# Design

The Today reading now returns the tracked open-work rows it already uses for the pulse, so a pulse
card's count and the filtered My work list come from the same array. The watched cards table joins
`watchedItemIds` to the current graph for board, column, start and due context, and **Stop watching**
calls the existing `toggleWatch` door (which sends the instance request or updates the demo's local
watch list). Watched updates filter `inboxRows` to current watched ids and activity event types
(created, moved, blocked/unblocked, updated, noted, initiative health and objective mapping),
rendering actor faces and sentences like Board Activity with no inbox read state.
