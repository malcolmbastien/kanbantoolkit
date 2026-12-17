# Design

`WorkflowHeader` is the one shelf every flow uses, so its neutral classes remain the default and it
gains an optional `surface` class override. The boundary workflow — a lens, not a board flow —
passes `BOUNDARY_WORKFLOW_HEADER`, a role constant in `lib/colors.ts` holding `border-amber-300
bg-amber-100`, matching its existing amber mark (`#f59e0b`). Because the colours are Tailwind steps,
the dark theme's step definitions keep the header warm and distinct without any `dark:` variant.
The rest of the boundary workflow is untouched.
