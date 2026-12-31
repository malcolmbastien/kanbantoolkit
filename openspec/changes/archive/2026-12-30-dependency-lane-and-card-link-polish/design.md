# Design

`BoundaryWorkflow`'s `BoundaryCard` becomes one compact summary row at every board detail level. It
keeps `data-boundary-card`, `data-boundary-state`, `data-boundary-detail="summary"` and the
selection/announce/reveal logic so Connections lens endpoints, `focusBoundary`, boundary deep links
and dependent-card highlighting continue to work. The row shows the title button, Open action,
optional identity strip/label, home board, waited-on count, and up to three waiting-card buttons
with a `+N more` count; stage columns, flow strip, scroll and collapse remain.

`BoardCanvas` passes `openLink` as `openItem(itemId)` instead of `revealItem`, so a Full card's link
row opens the linked item's side drawer in place. External items get ItemPanel's existing off-board
notice and **Open on board** action. `DependencyLinks` drops the `ArrowUpRight` icon; the row still
carries `data-card-link-away` and includes "on another board" in its title.
