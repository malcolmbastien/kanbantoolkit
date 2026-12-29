# Design

The Stitch project `448764971023719070` screen **Delivery Views — Progress & Chart Colour
Specification** recommended Cool Slate `#94a3b8` (dark `#cbd5e1`) for not-started / Committed,
Calm Indigo `#4f46e5` (dark `#818cf8`) for In Progress and Muted Sage `#15803d` (dark `#4ade80`)
for Done, with neutral track `#e2e8f0` / `#334155`, gridlines `#f1f5f9` / `#1e293b` and axis text
`#64748b` / `#94a3b8`.

`--color-chart-{committed,in-progress,done,track,grid,axis}` hold the tokens in `index.css` and
`dark.css`. `STAGE_STACK` reads the chart stage vars and feeds `StageProgressBar`, the Cumulative
Flow diagram and the drawer Flow split; `BUCKET_DOT` and `statusDot` use the same slate, indigo and
green marks. The scatter chart uses the chart axis/track tokens. Board columns, chips, pills,
Timeline bars and stage dots continue to read the column stage palette.
