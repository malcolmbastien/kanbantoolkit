# Design

`STAGE_STACK` becomes the same reference as `STAGE_COLOR`. Delivery progress therefore resolves
`--color-stage-committed`, `--color-stage-in-progress` and `--color-stage-done` — blue `#1d4ed8` /
`#60a5fa`, burnt terracotta `#c2410c` / `#fb923c` and emerald `#047857` / `#34d399` — matching the
Delivery columns. Discovery stages keep slate, yellow and taupe, so the six stage families remain
mutually distinct. `BUCKET_DOT` and `statusDot` use the matching blue/orange/emerald solid tokens.
The three `--color-chart-{committed,in-progress,done}` variables and the unused green ramp/tokens
are removed; `--color-chart-{track,grid,axis}` stay for chart furniture.
