# Design

`WorkspaceShell` keeps only navigation, the aligned counts, and the **New category** / **New
label** creation forms in the rail. Category and label rows become a single select button plus
the count, with no action slot, hover pencil/trash or inline form.

`BoardWorkspace` owns the edit state (`editingCategory`, `editingLabel`), cleared whenever the
selection or tab changes. When a live non-General category is selected with `board.design`, its
title row shows **Rename** and **Delete** buttons (`data-category-controls`); Rename opens an
inline `data-category-edit-form` with Save/Cancel, while Delete uses the existing confirmation
that moves boards to General. When a label is selected, `data-label-controls` shows **Edit** and
**Delete**; Edit opens `data-label-edit-form` with name, colour swatches and Save/Cancel, while
Delete uses the existing confirmation and clears the selection. General shows no controls. Both
buttons use the shared `tap` touch floor and are hidden while archived boards are being browsed.
