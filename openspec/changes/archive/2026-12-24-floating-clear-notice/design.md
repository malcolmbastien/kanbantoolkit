# Design

The floating notice sits in a `relative` board layer, so centring it is `left-1/2` with a
`-translate-x-1/2` offset and a width capped to the board's own width. It stays hidden while the
filter drawer or Quick filters menu is open and appears when either closes if a filter remains.

Removing the secondary-bar Clear filters button means the Filters split control never gains or
loses a neighbour as filters change, so it and an open Quick filters menu stay put. Clearing is
still one press away in the notice, and the drawer's active-filter bar and handheld Board actions
sheet keep their existing Clear filters controls.
