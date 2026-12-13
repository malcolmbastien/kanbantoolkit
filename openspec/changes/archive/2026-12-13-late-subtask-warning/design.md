# Design

## The name

Every surface already says "sub-tasks" except the drawer's heading and two tooltip titles. Those three strings change; nothing stored does. `Item.checklist`, `ChecklistEntry`, the store's `*ChecklistEntry` actions, the server column and the converter's `checklist_shortened` code all keep their names — they are the persisted and wire shape, and a codebase-wide identifier rename would touch the migration history and the import format to change nothing a reader sees. The spec's requirement heading keeps "checklist entry" for the same reason the archive merge keys on it; its body now says sub-task.

## The warning

One reading, in `due.ts` beside the other due arithmetic: `lateSubtasks(item, now)` returns the entries that are open and whose day `dueState` calls overdue. A ticked entry is complete however old its day; a missing or unparseable day says nothing, as everywhere else.

That list becomes one signal in `attentionSignals` — `lateSubtask`, label *N late sub-tasks*, why *N open sub-tasks are past their due date*, tone `risk`, the same weight as the card's own overdue. Because the drawer, the warnings composition and the board's attention reading all read `attentionSignals`, the warning appears in all three from the one rule, and it is counted and tiled in the attention band like every other signal.

The card face does not read `attentionSignals` — it composes its marks in `cardAttention` from the item's own facts, so the same reading is added there as a mark with the same words. The drawer's sub-task row shows the late reading at the date itself: the bare day becomes `dueLabel` in the warning colour while the entry is open and late.

Initiative health is deliberately untouched. Health flags describe the work *below* an initiative; a sub-task belongs to its card outright, and the card's own warning is the finding. Rolling it up would also double-say it on the leaf through the parent reading.
