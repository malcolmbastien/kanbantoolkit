# Design

`BoardWorkspace` renders one control in the Home type-filter row: when `homeArchived` is false it
is **Archived** with an always-visible count; when true it is **Back to <selectionName>** (or
**Back to boards**) and toggles `homeArchived` off. The archived section header keeps its heading
but no second back button. The filter buttons and the toggle move to `h-8` and `text-body` with
14px icons. The label covers the visible text so screen-reader naming stays aligned with what is
on screen.

`WorkspaceShell` widens the desktop rail from `md:w-56` to `md:w-72` and narrows the reserved row
action slot from `w-16` to `w-11` (`w-36` remains under a coarse pointer); names keep their
tooltip (`title`) when a name is truly longer than the row.

`TodayView` gives the High Priority pulse card `text-orange-700`, a soft `bg-orange-50` surface
with `border-orange-200`, and an orange active ring, keeping Overdue and Blocked on their rose
warning surface. All colours are Tailwind steps that `dark.css` already redefines, so no new token
is needed.
