# Design

`buildBoardModel`'s `cardLinks` pass filters dependency and dependent links with
`isOpen(dependencyState(...))` before mapping titles/stages/blocked state; a card with no remaining
links gets no `CardLinks` entry. Thus the existing `DependencyLinks` total/count and card face
section disappear when everything is closed.

`DependencyLinks` maps `Depends on` to amber (`text-amber-800`, `bg-amber-100` arrow chip,
`border-amber-400` row edge) and keeps `Waiting on this` indigo. A linked item that is blocked
overrides the row edge to `border-rose-400` while retaining its rose **Blocked** badge. The source
card's own blocked surface still uses the existing overall rose treatment; green remains reserved
for Done. Tests cover open-only counts, hidden closed rows, colours, and blocked badge/state.
