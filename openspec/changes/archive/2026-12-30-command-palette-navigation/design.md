# Design

`CommandPalette` receives the current `views` from `boardViews` and `inBoard` (not the workspace
views) from `App`, plus workspace navigation callbacks that reuse `App`'s unsaved-design
confirmation. Workspace places, categories and labels always appear as palette entries; board views
and flights appear only when `inBoard` is true and not while a board layout draft is open.

Category and label entries come from `boardCategoryChoices` (including the virtual Uncategorized)
and `boardLabels`; choosing either clears the other selection and board-type filtering, sets
`homeTab='boards'`, and opens Workspace Home. Palette kinds gain place/view/category/label labels.
