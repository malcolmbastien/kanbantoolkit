# Design

`BoardWorkspace` replaces `data-category-controls` / `data-label-controls` button pairs with a
wrapping `data-vocabulary-menu` containing one 32px ghost icon button (`MoreVertical`) using the
subtle slate-500 tone. Its accessible name is `Category options for <name>` or `Label options for
<name>`, and it exposes `aria-haspopup="menu"` / `aria-expanded`.

Opening it renders a small `role="menu"` popover (`data-vocabulary-actions`) using the existing
`MenuRow`: **Rename** (category) or **Edit** (label), then **Delete** in the danger treatment.
Choosing an edit item closes the menu and opens the existing inline form; Delete closes it and
opens the existing confirmation. Escape and an outside pointer press close the menu, and changing
selection, tab or archived state resets it.
