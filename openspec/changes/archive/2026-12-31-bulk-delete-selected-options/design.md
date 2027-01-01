# Design

`BulkActions.tsx` renders its Delete button unconditionally in `fileAway`; `discoverySelection`
only changes the confirmation noun (`option` vs `card`) and title. Multi-selection context menus
in `CardMenu.tsx` follow the same rule when more than one item is selected while single-option
menus keep Discard only.
