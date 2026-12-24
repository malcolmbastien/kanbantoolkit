# Design

`Item.updatedAt` is an optional epoch-millisecond stamp written on creation and on every card
change (field and checklist edits, moves, notes, ticks, block/unblock, filing and restoring). Old
items without it read the newest of their history entries, resolution, filing and creation day, so
existing work still answers the filter. The server keeps `items.updated_at`, backfilled by
migration 69; history appends (moves and notes) advance it too.

`CardFilters.minUpdatedDays` mirrors `minCreatedDays`: the same four choices, one active category,
parameter token `updated:<days>`, saved-filter identity and matching rule. The Search view gains a
**Last updated** select with the same day buckets and facet counts, and its **Age** field becomes
**Time in lane** with **Any time in lane**. The eight Search fields share one aligned row on a
wide window.
