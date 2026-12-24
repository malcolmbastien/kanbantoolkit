# Design

`boardSearch.ts` gains `searchFacetCounts(input)` returning counts for each Search filter field.
Each field is counted by running the same board search with only that field's own filter removed,
so the counts respect the query, stage, notes and every other filter. Type, priority and person
tally each hit; tags tally each tag an item wears; initiatives tally every initiative in the
item's decomposition ancestry; Age and Created count the standard 7/14/30 day thresholds. The
same `searchBoard` excludes items whose type is Sub-task and accepts no Sub-task in its facets.

`BoardSearchView` memoises the counts alongside `hits`, passes counts into the styled
`SearchFilterMenu` options, the Age and Created native select labels, and `SearchPersonFilter`.
`PersonPicker` gains an optional `countOf` prop so only Search shows per-person counts and its
other callers keep their current list. Each count is shown quietly at the right of the row and
carries an item-count phrase for screen readers; the Type filter also filters Sub-task out of its
choice list. The Search board items used for tags and the empty state exclude Sub-task too.
