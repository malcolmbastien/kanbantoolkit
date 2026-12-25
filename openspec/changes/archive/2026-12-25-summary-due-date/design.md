# Design

The summary computes `dueState` for the item. When its tone is not `later` (overdue or due soon),
the Due row renders `dueDay` before the existing `DueChip`; when the tone is `later`, the chip's
own **Due <day>** label already carries the date. The expanded Due field and every other DueChip
surface are untouched.
