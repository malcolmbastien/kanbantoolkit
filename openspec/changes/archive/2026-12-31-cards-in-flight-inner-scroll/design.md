# Design

`CardsInFlight` measures the collapsed list's rendered height with a `useLayoutEffect` while the
five rows are shown, then caps the expanded list at that measured height with `overflow-y-auto`.
The footer toggle and row count change without changing the panel's intrinsic height, so the grid
row beside WIP and age stays fixed. The list carries `data-flow-aging-list` for the scroll check in
the browser test.
