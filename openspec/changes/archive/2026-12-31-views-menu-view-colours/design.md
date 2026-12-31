# Design

`WIDE_VIEW` in `TopBar.tsx` gains a `tone` class per view beside its existing `lit` classes. The
Views menu uses `tone` on inactive icons and `lit` on the active row, so the icon, label, check and
row tint all follow the same view colour family.
