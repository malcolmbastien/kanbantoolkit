# Design

- `CardActionsMenu` is a fixed-position `role="menu"` anchored to the More trigger's rectangle,
  right-aligned and clamped inside the viewport, following the lane layout menu pattern. It sits in
  the drawer DOM so the handheld dialog's focus scope includes its items.
- Actions keep the existing rules and wording: Duplicate is disabled when this board cannot copy
  the item, or omitted for an initiative/sub-task with the reason noted; Archive/Discard/Restore
  follow the item's state; Delete keeps its confirmation. Choosing an action closes the menu first
  and restores focus to the trigger so a confirmation dialog returns there afterwards.
- Escape is handled in capture and stopped before reaching the drawer's own Escape handling; the
  menu also closes on an outside press, drawer scroll or resize.
