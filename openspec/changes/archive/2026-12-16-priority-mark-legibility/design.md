# Design

`PriorityBadge` keeps its one-mark shape (no chip) and raises its defaults: `size = 16`,
`strokeWidth = 2.75`. `PRIORITY_META.dot` moves from 600 to 700 steps for all four priorities so
the thin chevrons hold contrast on both card surfaces and in both themes. The Mini branch in
`Card.tsx` passes `size={14}` instead of `11`; all other card placements (Full, Summary, hover
layer, pip preview) use the default 16px mark. No layout control changes; `aria-label` and title
stay the same.
