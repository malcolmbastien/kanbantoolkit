# Design

`DependencyLinks` in `CardParts.tsx` sets the `dependencies` group's `hint` to `must finish first`
beside the amber title, matching the `waiting on this card` hint on the indigo **Waiting on this**
group. The existing shared hint span renders it without changing row layout.
