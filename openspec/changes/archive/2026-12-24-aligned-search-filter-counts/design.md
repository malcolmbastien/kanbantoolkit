# Design

In `BoardSearchView`'s `SearchFilterMenu`, replace the conditional `<Check />` after the count
with a consistently rendered `h-3 w-3 shrink-0` slot carrying the check only when chosen. Because
every option has the same slot after its count and the same gap, the `ml-auto` count column ends at
one right edge on every row; selection changes only what is drawn inside the reserved slot.
