# Design

## Context

`TimelineView` currently lays out a board's initiatives through `layoutTimeline`, one scheduled initiative per row. `boardInitiatives` is the shared population for the board's initiatives flow, the dashboard and the timeline: items of the Initiative type placed on the board, never archived.

A Program board aggregates linked boards but has its own initiatives flow. Its population is therefore its own placed initiatives, not the linked boards' bands. The hierarchy is a single-parent forest, so every descendant has exactly one top-level ancestor.

## Goals / Non-Goals

**Goals:**

- Show the plan below a Program board's own top-level initiatives, including nested initiatives and cards.
- Reuse the existing geometry, axis, zoom, today marker, people, edge hints and unscheduled tray.
- Keep the timeline read-only and keep most of the work in pure domain code.

**Non-Goals:**

- Aggregating every linked board's own top-level initiatives into this timeline.
- Editing dates by dragging a row or a bar.
- Persisting collapse state or adding a URL parameter.
- Changing Team or Portfolio timelines.

## Decisions

- **A swimlane roots at the highest initiative placed on the board.** An initiative whose decomposition parent is not also placed on this board heads a swimlane. That keeps every placed initiative in exactly one swimlane even when its parent lives on another board, and it keeps the linked boards' own flows out of this reading.
- **Descendants come from the decomposition, not from placements.** A swimlane walks all decomposition children, so a team card below a nested initiative appears even though it is not placed on the Program board. The walk is deduplicated and skips archived work.
- **The layout owns rows, the surface owns collapse state.** `layoutProgramTimeline` returns a row list with a header row per swimlane and one row per dated descendant, so the label column and the bars cannot disagree about which row is which. Collapsed swimlanes are an input to the layout, because hiding rows must close the gap rather than leave a blank band. The collapsed set is component state, not workspace data.
- **Undated work is counted, not placed.** Only items with a target start or target end date get a bar. The header row still exists when the top-level initiative itself has no dates but its children do, and it says so. A swimlane whose whole subtree has no dates goes to the existing unscheduled tray.
- **Ordering is legible, not global.** Swimlanes are ordered by the top-level initiative's own target window, with an undated heading falling back to its earliest dated descendant; ordering by a card below the heading would let one early team card reorder the whole program. Descendants are depth-first with each sibling group ordered by earliest date then title. This keeps the parent above its children, which is what the indentation is claiming.
- **Team and Portfolio keep the current layout.** The grouped path is selected by the board's band, so the existing flat layout and its tests are untouched.

## Risks / Trade-offs

- A deeply nested subtree can make one swimlane long. Collapsing is the escape hatch, and the group header counts what is hidden.
- A card on several boards shows one board name. The first placement is used, as the board model already does for a single reading; the item panel remains the place to see every placement.
- Including every dated card can produce a large chart on a big program. The work is memoized on the graph identities, and rows are only built for items that have dates.
