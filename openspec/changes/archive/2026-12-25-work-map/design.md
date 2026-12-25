# Design

## Derivation

`src/domain/workMap.ts` is framework-free. It reads `boardInitiatives(graph, boardId, issueTypes)`
for the live initiatives placed on the board, then walks the board's live cards and their
`lineageOf` ancestors on that board. Each initiative collects its own assignees and the assignees
of the cards below it; `peopleOf` resolves directory names and **Former member**. The result is
deterministic arrays of work nodes, person nodes and assignment edges, with stable `work:` and
`person:` ids. Cards never enter the output.

## Layout and view

`src/domain/workMapLayout.ts` gives every node deterministic coordinates in a bounded two-column
canvas (people left, initiatives right, people ordered by mean connected-work height), with stable
edge curves. `src/components/WorkMapView.tsx` is a lazy chunk rendered by `App` and is entirely
local view state: a view toggle (Map/List; List on a phone), search, selected node, and map pan and
zoom. Nothing is written to the workspace. The map fits a bounded canvas, supports drag, wheel and
pinch zoom, zoom buttons and Fit map, and honours reduced motion through the shared stylesheet.
The list is the accessible equivalent reading grouped by initiative, with the same search,
selection and inspector.

## Navigation

`showWorkMap` joins the non-persisted `ViewState` flags, `ViewName` and `ViewFlags`; `viewOf`,
`useUrl`, `titleFor`, `boardViews`, `TopBar`, `PhoneTopBar`, `setView` and `App` follow the same
rules as the other board views. The tab is inserted between Flow and Archive for team boards only;
program and portfolio boards never show it and refuse a direct link, leaving them on the board.
