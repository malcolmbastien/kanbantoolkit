# Design

`LEAF_MIN_WIDTH` in `boardDetail.ts` keeps `mini: 112` for the tile scan and sets `compact`,
`summary` and `full` to `280`. Root track and nested split floors already derive from
`leafMinWidth(detail)`, so one constant change preserves the column grid across card densities. The
initiatives flow's flex tracks are already width-stable; the browser test checks both workflows.
