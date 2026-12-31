# Design

The shell's outside-press handler allowlists only the open-action controls (Work map open
dependency/source/initiative and Program dependency item buttons), not the inspector container.
Team and Program Work map views compare the pressed item against `selectedItemId`: the same item
calls `openItem(null)` to dismiss the drawer; another calls `openItem(id[, boardId])` to switch it.
All other presses inside a Work map inspector fall through to the normal outside-press dismissal.
