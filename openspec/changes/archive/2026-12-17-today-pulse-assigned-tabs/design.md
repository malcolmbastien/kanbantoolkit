# Design

`todayReading` now reads the same `MyWorkEntry`-shaped assigned rows the tabs use instead of
re-deriving a separate assigned-or-watched population. The filtered pulse list also filters those
same rows. The My work tab bar stays rendered in both modes; a pulse filter appears as a banner
below it and tab presses clear the filter.
