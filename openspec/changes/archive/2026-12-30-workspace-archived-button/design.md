# Design

`WorkspaceShell` drops the per-category archived button, its count and the `Archive` import; the
rail category rows keep only their name, optional edit actions and live count.

`BoardWorkspace` derives the archived pool from the same category/label filters as the live list
(`filterHomeBoards(..., { archivedOnly: true })`) and narrows it by the selected band. The
`Archived` toggle sits in the existing filter row after the `All / Team / Program / Portfolio`
group with `ml-auto`, `data-home-archived-toggle` and a count for the current selection. The
archived view keeps the selection, title (`<selection> — Archived boards`, or `Archived boards`
with no selection), band filtering, back action and unarchive actions. `data-archived-boards`
marks the view with the selected category or `all`.

The change is view state only: `homeArchived` stays in the non-persisted store, `clearHomeFilters`
still clears it, and no workspace field or migration changes.
