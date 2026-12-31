# Design

`linkRow` reads the linked item's `blocked` flag directly. A blocked item keeps its one row in the
Relationships list, gets a `data-link-blocked` marker, a pale `bg-rose-50` surface with rose hover,
and a rose **Blocked** badge; its title includes the blocker reason when present. The
`dependencyGroup` helper no longer takes a notice slot, and `Depends on` passes only its dependency
rows. The Overview waiting warning keeps its own list and blocked badge.
