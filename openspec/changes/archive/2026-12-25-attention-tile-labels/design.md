# Design

The nine attention tiles share the dashboard's 1024px width, leaving roughly 113px per cell at the
nine-column breakpoint. The tile label now renders with `whitespace-nowrap`; at `xl` the cell's
horizontal padding and icon gap tighten (`px-2`, `gap-1`), giving the full **Late sub-task** label
room inside the tile. Narrow three-column layouts keep their roomier padding.
