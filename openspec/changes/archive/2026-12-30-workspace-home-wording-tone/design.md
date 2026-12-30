# Design

Blueprint tokens move from `#173d72` to `#245f9f` in light (`#1d4f86` in dark) with a lighter grid,
plate line, ink and muted metadata. Templates becomes the page title whenever the Templates tab is
active (`onTemplates` takes precedence over category/label selection), and the rail's Templates
entry clears the board filters before switching. `UNFILED_CATEGORY_NAME` keeps the internal id
`unfiled` but its user-facing value becomes `Uncategorized`; creating or renaming a category to
either **Unfiled** or **Uncategorized** stays refused.
