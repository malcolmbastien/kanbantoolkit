# Design

## Decisions

**Compact is a row, not a tile.** Mini tiles wrap in a grid and need their own insertion maths
(`dense`). Compact cards stack in the cell like Summary and Full, so `DropColumn`, `insertionIndex`
and `gapUnder` take their existing non-dense path and no drop logic changes.

**One card component, one more branch.** `Card` already draws one face per level. Compact is a
fourth face in the same component, so the type colour, the blocked/warning rules (`cardAttention`),
the people and the dates keep one source. Its reading is the card's accessible name and its native
tooltip, the same sentence the Mini tile gives: a row has no room for a layer of its own and the
tooltip needs no extra state per card.

**Anatomy, left to right:** a 4 px type-colour edge, the title (one line, truncated), a warning
triangle or the **Blocked** word, the due chip, and one avatar with a `+n` when there are more. Row
height is about 28 px against 76 px at Summary. A wide (initiative) card keeps its percentage,
because without the number an initiative row says nothing about the work below it; the bar is left
to Summary and Full. The Waiting-on door is not drawn: the reading names the open dependencies.

**The dial is ordered by how much it shows:** Mini, Compact, Summary, Full. Adding the level in the
middle keeps `nextDetail` and the arrow keys working unchanged. No default changes: a missing entry
is still Full.

**Persistence.** The level is a string per board in the browser cache. `isBoardDetail` already drops
an unknown value, so a cache written by this build is read by an older one as Full. No version bump
and no migration.

**Initiatives cells.** `min-h-[96px]` on an initiatives cell is the air this proposal removes; at
Compact it becomes the height of one row plus padding. The cell stays the drop target, so nothing
about *where* an initiative can go changes. The `+ Initiative` button keeps its place in a Backlog cell.

**Boundary cards** (a dependency from another board, shown in the boundary workflow) follow the
dial too. At Compact they draw as one line with the type colour, the title and the home board.

## Alternatives

- *Making Summary denser.* Summary is the level people chose for the footer facts; shrinking it
  would take that choice away.
- *A "density" toggle apart from the dial.* Two controls for one reading choice. The dial is already
  the place and already has the keyboard behaviour.

## Risks

- A Compact row is a small target on touch; it keeps the `pointer-coarse` minimum height used elsewhere.
- Colour alone must not carry a warning: the marker is a triangle with an accessible name, as at Summary.
