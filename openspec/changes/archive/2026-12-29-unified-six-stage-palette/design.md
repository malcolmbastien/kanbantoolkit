# Design

Stitch's **Unified Six-Stage Palette — Delivery & Discovery** (project
`448764971023719070`) supplies one family per stage, with a deeper accent for columns/chips and a
lighter segment tone for progress:

| Stage | Family | Light accent | Light segment | Dark accent | Dark segment |
| --- | --- | --- | --- | --- | --- |
| Ideas / Backlog | Plum / Soft Violet | `#7e22ce` | `#a855f7` | `#c084fc` | `#c084fc` |
| Explore | Amber / Gold | `#b45309` | `#f59e0b` | `#fbbf24` | `#fbbf24` |
| Ready to commit | Warm Taupe | `#78716c` | `#a8a29e` | `#a8a29e` | `#78716c` |
| Committed / Not started | Calm Slate | `#64748b` | `#94a3b8` | `#94a3b8` | `#64748b` |
| In Progress | Confident Indigo | `#4f46e5` | `#6366f1` | `#818cf8` | `#818cf8` |
| Done | Clear Green | `#15803d` | `#22c55e` | `#4ade80` | `#4ade80` |

Each `STAGE_STACK` entry resolves its `--color-chart-<stage>` segment token; `BUCKET_DOT`,
`statusDot` and the Strategy map's objective progress use the same segment tones. `STAGE_COLOR`,
`STAGE_BAR` and `STAGE_DOT` keep the deeper accents. `STAGE_COLUMN` moves Ideas to violet/dashed
violet, Explore to amber, Committed to slate, In Progress to indigo and Done to green; Ready stays
stone. The discovery column tokens take Stitch's light surfaces and deeper dashed frames
(`#a855f7`, `#f59e0b`, `#78716c`), while dark role tokens are solid composites of Stitch's
translucent fills (`#231636`, `#2c1a0f`), with Ready's surface held at stone-950 `#1c1917` for
card separation and borders at `#6b21a8`, `#92400e` and `#57534e`.

`src/dark.css` restores the green ramp for Done and keeps the slate/indigo ramps used by the
Delivery columns. Chart track, gridline and axis tokens remain `#e2e8f0` / `#f1f5f9` / `#64748b`
(light) and `#334155` / `#1e293b` / `#94a3b8` (dark). The earlier separate chart palette is
retired because Ideas' move from slate to violet frees slate for Committed; all six families stay
distinct and progress matches its column.
