# Design

All card faces share the same horizontal inset through Tailwind `px-3` (12px): `CardHeader`'s
strip, Full and wide-initiative bodies and footers, Summary title/progress/footer rows,
`CardFooter`, the exit-criteria checklist and `BoundaryWorkflow` bodies. Change those to `px-2`
(8px) so every row aligns at the same edge. The Compact row's accent variant already starts at the
edge; its plain-left variant uses `pl-2` while its right padding stays `pr-1.5` (6px). Vertical
padding and type scale are untouched.
