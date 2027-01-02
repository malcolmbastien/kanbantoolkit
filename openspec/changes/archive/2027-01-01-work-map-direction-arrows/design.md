# Design

## Context

`workMapLayout.ts` already computes deterministic routes with sampled points for every edge, and both
Work map canvases draw those paths inside an `aria-hidden` SVG. The layout reserves space for the
Program dependency node but has no directional mark. Connections outside the Work map use a small
arrow at the target end to mean “waits on”.

## Decisions

- **Derive arrowheads from the drawn route samples.** `workMapEdgeShape` returns the existing path
  plus small open-chevron paths at the route ends, computed from the route's tangent near the node
  boundary and moved slightly clear of the card. The mark is deterministic with the route, needs no
  extra DOM measurement and shares the line's colour, stroke and active/dim layer.
- **Arrowheads belong only to dependency edges.** Team external dependencies and program team
  dependencies are directed wait relationships where either end could depend on the other.
  Program contribution edges always run from a team to an initiative by node kind (the reverse
  never exists), and person membership edges are undirected; arrows there would repeat node roles
  or imply flow, so those lines stay plain.
- **Program bidirectional pairs use a double-ended arrow.** A program team pair still draws one
  connection and one dependency node. If its edges include both directions, the connection carries an
  arrowhead at both ends; a single-direction pair carries one at the target end. No second line or
  new node is added, and the inspector keeps naming each direction.
- **Arrows are decorative.** The SVG remains `aria-hidden`; the legend gains a small arrow cue beside
  **Depends on** only, while inspectors, list rows and accessible text continue to state direction.

## Risks / Trade-offs

Busy maps have more marks near card edges. Keeping the chevron small, matching line weight and
letting it inherit active/dim opacity avoids clutter; the existing route clearance and marker
reservation still keep cards legible.
