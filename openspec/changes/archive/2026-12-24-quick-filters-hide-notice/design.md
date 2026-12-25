# Design

`FiltersControl` owns the Quick filters popover's open state; `ActiveFilterNotice` is a sibling in
`BoardView`. The control reports its menu state to the board through a callback, synced in a layout
effect so the notice leaves before paint when the popover appears and returns when it closes or the
control unmounts. The notice already disappears while the filter drawer is open, so this extends the
same rule: do not draw the floating count where a menu or drawer already covers it.
