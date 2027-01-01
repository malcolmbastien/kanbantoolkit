# Design

Embedded lane footers, the board-summary initiative footer, the Discovery option button and the
secondary-bar Card/Initiative actions carry `data-board-add`. App's document mouse-down listener,
which dismisses a side drawer on empty ground, ignores targets inside `[data-board-add]` alongside
the existing panel/control exceptions. The actions stay on `onClick`, so a held press does nothing
until release creates and opens the new item in the drawer.
