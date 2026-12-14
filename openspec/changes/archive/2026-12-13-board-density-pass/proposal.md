# Proposal

skip_specs: true — a visual density pass; no observable behaviour changes.

## Why

At 1280×800 a board at Full shows 6 of 18 cards and its first card starts 189 px down the screen.
Mini, the level meant for scanning, is taller than Compact because every cell keeps a 96 px floor.
The frame — bars, headers, floors, paddings — takes the room the work should have.

## What Changes

- The board's measures become named tokens in `src/index.css` (card padding, gaps, header heights,
  cell floors) and the components use them.
- The frame shrinks: bars, flow headers and column headers get lower, the gaps between columns and
  flows get smaller, and a cell's floor depends on the level of detail.
- Column and card titles get smaller type; the type scale's two upper steps come down
  (title 15 → 14 px, heading 18 → 16 px). Nothing goes below 11 px.
- A cell's **Add card** / **Add initiative** offer moves from the foot of the Backlog cell into its
  column header as a plus button with the same accessible name. It is offered in the same cells and
  at the same levels as before.
- A column over its WIP limit keeps its warning treatment on one line.
- A Compact row no longer widens its column.

Out of scope: any change to what a level shows, to the default level, to colours, to the drawer,
the Timeline and the dashboards beyond the two type steps they inherit.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

_None._

## Impact

- `src/index.css`, `src/components/{Card,BoardSummary,BoundaryWorkflow,BoardView,TopBar,WorkflowHeader,DetailDial,DropColumn}.tsx`,
  `src/components/board/LaneBox.tsx`, `src/components/card/*`
- e2e tests that encode a class or a height.
