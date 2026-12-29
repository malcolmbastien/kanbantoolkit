# Design

`inDiscovery(itemId, graph)` reads the item's placements and treats a placement in a lane whose
effective stage is a discovery stage (`ideas`, `explore`, `readyToCommit`) as a discovery option.
`canDepend` checks it for both endpoints before the decomposition and loop rules, so the picker,
store and server all read one rule. The server answers `cannot_depend` with a discovery-specific
message; the store and picker simply refuse. Browser state migration v51, SQL migration 73 and
workspace parsing drop stored links with a discovery endpoint.

The Details disclosure removes the CSS rule that hid `[data-overview-summary-content]` on `[open]`.
The summary grid stays visible, and the existing `[data-overview-fields]` wrapper sits directly
beneath it. The reveal is still a native `<details>` with the same constant-width toggle.

Spacing reductions are local to the drawer: `Field` uses a 2px label gap, wells use `py-1`
instead of `py-1.5`, the drawer's scroll area uses `space-y-4` and `py-3`, the Details card and
field grid use `py-2` and `gap-y-2`, section headings use `space-y-1.5`, sub-task rows use `py-1`
and the composer uses `py-2`. The External link fields keep their two side-by-side wells.
