# Design

## One small component per row

`FlowScrollHint` takes the row's horizontal scroller ref and watches it with a passive scroll
listener, a `ResizeObserver` on the scroller and its direct children, and a child-list
`MutationObserver` to pick up newly mounted/scrolled content. Measurements are coalesced to one
animation frame and state changes only when a side changes.

The cards canvas, initiatives flow and boundary workflow each wrap their scroller in a relative
container and render the hint as a pointer-events-none overlay. Nothing enters the scroll content
or affects layout, drag/drop hit testing or the column strip.

## What it looks like

A short gradient fades content into `--color-board-ground` at the edge, with a small 20px rounded
chevron pill near the top so it stays legible without shouting. It is `aria-hidden` and purely a
visual cue; the row remains scrollable by wheel, drag-pan, keyboard/scroller or touch as before.
On a handheld screen the existing column strip is the stronger wayfinding aid, so the overlay is
hidden there.

## Edge states

- Right visible when `scrollLeft + clientWidth < scrollWidth - 1`.
- Left visible when `scrollLeft > 1`.
- At the start only right shows; at the far end only left shows; mid-scroll both show.
- Each flow measures its own scroller, so scrolling one row never moves another row's hint.
