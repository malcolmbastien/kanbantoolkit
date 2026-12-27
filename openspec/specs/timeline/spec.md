# timeline Specification

## Purpose

Lets a Program board's timeline show the plan for the work below its top-level initiatives.

## Requirements

### Requirement: A Program board's timeline groups work by its top-level initiatives

On a Program board, the timeline SHALL draw one collapsible swimlane per top-level initiative among the initiatives placed on that board. A top-level initiative SHALL be one whose parent initiative is not also placed on the board. Every placed initiative SHALL appear in exactly one swimlane.

#### Scenario: A nested initiative is shown below its top-level initiative

- **WHEN** a Program board holds a top-level initiative and a nested initiative below it
- **THEN** the nested initiative appears on an indented row inside the top-level initiative's swimlane
- **AND** it does not appear as a separate top-level swimlane

#### Scenario: A placed initiative whose parent lives on another board

- **WHEN** a Program board holds an initiative whose parent is not placed on that board
- **THEN** that initiative heads its own swimlane
- **AND** its descendants appear below it

### Requirement: A swimlane shows all dated descendants, including cards

A Program board's swimlane SHALL include every non-archived descendant of its top-level initiative that has a target start date, a target end date, or a due date, whether the descendant is an initiative or a card. Descendants from other boards SHALL be included. An item SHALL NOT appear in more than one swimlane.

#### Scenario: A team card below a nested initiative

- **WHEN** a card on a linked team board is a descendant of an initiative in the swimlane
- **THEN** the card appears on its own row beneath that initiative
- **AND** its board is named in the row

#### Scenario: An archived descendant

- **WHEN** a descendant is archived
- **THEN** it is absent from the swimlane

### Requirement: Undated work is counted, never placed

A descendant with neither a target date nor a due date SHALL NOT be given a position on the axis. The swimlane SHALL name how many descendants have no dates. A top-level initiative with no dated work anywhere below it SHALL appear in the unscheduled tray.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one child with neither a target date nor a due date
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no dates

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date or a due date
- **THEN** the top-level initiative appears in the unscheduled tray
- **AND** it is not drawn as a swimlane on the axis

### Requirement: A swimlane can be collapsed and keeps its place

A person SHALL be able to collapse a swimlane. Collapsing SHALL hide its descendant rows without hiding the top-level initiative's row or changing the axis. The collapsed state SHALL NOT be workspace data.

#### Scenario: Collapsing a swimlane

- **WHEN** a person collapses a swimlane
- **THEN** its descendant rows disappear
- **AND** the top-level initiative's row and bar remain
- **AND** another swimlane's rows stay in their own place on the axis

### Requirement: A due date is a key date of its own

The timeline SHALL mark an item's due date on its row, separately from its target window. A due date SHALL NOT change the target window, status, rollup or section. An item with a due date but no target date SHALL be placed at the due date rather than left in the unscheduled tray. A due date outside the target window SHALL widen the axis to hold it.

#### Scenario: A due date beside a target window

- **WHEN** an item has a target window and a due date
- **THEN** its bar keeps the target window
- **AND** a distinct due marker appears at the due date
- **AND** the frozen row names the due date

#### Scenario: A due date with no target dates

- **WHEN** an item has a due date and neither target date
- **THEN** it is drawn as a due milestone on that day
- **AND** it is not in the unscheduled tray

#### Scenario: A due date outside the target window

- **WHEN** an item's due date falls after its target end date
- **THEN** the axis includes the due date
- **AND** the due marker is drawn on the row

### Requirement: The timeline opens on today and can return to it

When today lies inside the timeline's axis, the timeline SHALL open with today in the visible part of the axis. A named **Today** action SHALL bring today back into view after the reader has scrolled away. When today lies outside the axis, the action SHALL be unavailable rather than invent a day.

#### Scenario: The first reading of a board

- **WHEN** a person opens a board's timeline and today is inside its axis
- **THEN** the today marker is visible without scrolling

#### Scenario: Returning to today

- **WHEN** a person has scrolled away and chooses Today
- **THEN** the axis scrolls back to the today marker

#### Scenario: Today is outside the axis

- **WHEN** every dated item on the board lies before or after today
- **THEN** the Today action is unavailable

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, board when it has one, status, target window or due date, and progress for an initiative. A card SHALL also name its type. A top-level swimlane SHALL additionally name how many items sit below it and how many have no dates. The top-level heading SHALL be the leftmost label in its swimlane, with every descendant indented to its right.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading
- **THEN** its board, status, dates, progress and the count of items below are visible
- **AND** the heading's name begins to the left of its first child's name

#### Scenario: A card row

- **WHEN** a person reads a card below an initiative
- **THEN** its board and type are visible
- **AND** its due date is visible when it has one

### Requirement: The axis spans the work, not blank calendar edges

When the timeline has dated work, its axis SHALL begin on the earliest dated item and end on the latest. The first and last month bands SHALL cover only the days inside that span, so a month header and its day columns still agree. An empty timeline SHALL keep its current-month axis.

#### Scenario: The first work starts mid-month

- **WHEN** the earliest dated item starts on 25 September
- **THEN** the axis begins on 25 September
- **AND** no blank days before it are drawn

#### Scenario: The last work ends mid-month

- **WHEN** the latest dated item ends on 30 April
- **THEN** the axis ends on 30 April
- **AND** the April band covers only its days inside the axis

#### Scenario: There is no dated work

- **WHEN** a board has no dated items
- **THEN** its axis remains the current month, so the empty chart still has a scale

### Requirement: An edge milestone keeps its label inside the grid

A milestone near the end of the axis SHALL label itself to the left of its marker, so its name and people stay inside the month grid that explains the date.

#### Scenario: A milestone on the final day

- **WHEN** a milestone marks the last day of the axis
- **THEN** its label is drawn to the left of the marker
- **AND** the label remains inside the axis

### Requirement: A due date before the target is called out

When an item has a due date and a target date, and the due date falls before the target end — or before the only target date when there is no end — the timeline SHALL give its bar and due marker the warning treatment and make the frozen row and tooltip say **due before target** in the warning tone. A due date on or after the target end, or an item with no target date, keeps the ordinary treatment. This reading SHALL NOT change the due date, target window, status, rollup or section.

#### Scenario: The promise is before the planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its bar carries the warning accent
- **AND** its due marker carries the warning treatment
- **AND** its frozen row says **due before target** in the warning tone
- **AND** its tooltip says **due before target**

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its bar keeps its ordinary treatment
- **AND** its due marker keeps the ordinary treatment
- **AND** the row does not say **due before target**

#### Scenario: There is no target date

- **WHEN** a card has a due date and no target date
- **THEN** its bar keeps its ordinary treatment
- **AND** its due marker keeps the ordinary treatment
- **AND** no **due before target** reading is invented

### Requirement: A Program timeline ties a child row to its parent

The frozen column of a Program timeline SHALL draw a guide from a parent row through its descendants, with a branch into each child. The guide SHALL stop at the parent’s last descendant. A collapsed swimlane SHALL hide the guides with the descendant rows it hides. The guide SHALL remain visible when the parent’s bar is outside the visible date axis.

#### Scenario: A child sits below its parent

- **WHEN** a Program timeline has a parent initiative with several descendants
- **THEN** a trunk descends from the parent’s row through the last descendant
- **AND** each child has a branch from that trunk
- **AND** the child’s indentation still places its name to the right

#### Scenario: A swimlane is collapsed

- **WHEN** a person collapses a swimlane
- **THEN** its descendant rows and their guides disappear
- **AND** the heading and its own guide to the next swimlane remain

### Requirement: An initiative’s child window is derived from its dated work

The timeline SHALL derive each initiative’s child window from its dated descendants: the earliest start and the latest end, counting a descendant’s target start, target end and due date. An archived branch SHALL NOT contribute. The child window SHALL NOT change the item’s own dates, status, rollup or section, and SHALL NOT be stored.

#### Scenario: The work below starts before the initiative

- **WHEN** an initiative has its own target window and a descendant starts earlier
- **THEN** the initiative keeps its own bar
- **AND** a dashed range on its row extends to cover the child window

#### Scenario: The initiative has no dates of its own

- **WHEN** an initiative has no target or due date but has dated descendants
- **THEN** it is drawn as a dashed bar covering the child window
- **AND** its row says it is rolled up from children
- **AND** it is not left in the unscheduled tray

#### Scenario: There is no dated work below

- **WHEN** an initiative has no dated descendants
- **THEN** no child window is invented
- **AND** its own dates, or its place in the unscheduled tray, are unchanged

### Requirement: An empty timeline reads above the chart grid

When a timeline has initiatives but no dated work, its empty-state message SHALL be painted above
the day grid and weekend shading so the words remain whole and legible on the current-month axis.

#### Scenario: No dated work

- **WHEN** every initiative on the board has neither a target date nor a due date
- **THEN** the current-month axis draws with no bars and shows the empty message
- **AND** the message sits above the weekend columns and grid lines rather than behind them

### Requirement: The timeline scale offers semantic calendar steps

The timeline SHALL offer the semantic scales Day, Week, Month, Quarter and Year, showing all at once and marking the selected one, plus a Fit action that fits the work span. Changing the scale SHALL preserve the anchored day under the left edge of the axis, change the header bands and grid to the scale's unit, and keep the scale in the address. Pressing `+`/`-` SHALL step the scale, ⌘/Ctrl-wheel SHALL zoom, and `T` SHALL return to today. Old `zoom` links SHALL still open a valid scale.

#### Scenario: Choosing a semantic scale

- **WHEN** a person chooses Week on the timeline
- **THEN** the header ticks are week bands and the grid names week and month boundaries
- **AND** the day under the axis's left edge stays the same day
- **AND** the address names `scale=week`

#### Scenario: Fitting a long plan

- **WHEN** a person presses Fit
- **THEN** the axis fits the whole dated work into the visible chart
- **AND** the scale is chosen to keep the header legible and Fit is marked pressed

#### Scenario: A legacy zoom link

- **WHEN** a link names `zoom=compact` or `zoom=wide`
- **THEN** the timeline opens on a valid semantic scale and normalises the address

### Requirement: Timeline dependencies draw and flag date overlap

The timeline SHALL draw each wait-for link whose endpoint bars are both visible as an arrow from
blocker finish to dependent start, in a read-only toggleable layer. A line turns to the conflict
colour when the dependent starts before the blocker finishes; due dates are not scheduling
constraints. A legend SHALL name the colours, and selecting a line SHALL show both items and their
sequence or overlap reading.

#### Scenario: Reading a clear dependency

- **WHEN** a Program timeline shows a dependency whose dependent starts on or after the blocker finishes
- **THEN** an arrow is drawn between the bars
- **AND** the line uses the clear colour and the legend explains both colours

#### Scenario: Overlapping dependency dates

- **WHEN** the dependent target starts before the blocker target finishes
- **THEN** the dependency line is marked as a conflict in the overlap colour
- **AND** selecting the line names both items and says their target dates overlap

#### Scenario: Hiding dependencies

- **WHEN** a person turns the dependency layer off
- **THEN** dependency lines leave the chart while the plan stays unchanged

### Requirement: Timeline search and facets narrow the plan

The timeline SHALL offer a search field and a filter panel for board, owner, stage, priority,
warnings-only and hide-done, with an active result count and a Clear filters action. Filters
SHALL narrow rows before layout without changing the work or geometry; a matching descendant
keeps its swimlane heading as context. Search SHALL match title, description, board, type and
stage words. A filter that leaves no work SHALL show a filter-specific empty state above the grid.

#### Scenario: Searching the plan

- **WHEN** a person types words in the timeline search
- **THEN** only matching entries remain and their swimlanes stay as context
- **AND** the controls show the visible count against the total

#### Scenario: No matches

- **WHEN** the active search or filters match no work
- **THEN** the chart says no work matches these filters rather than claiming nothing is dated
- **AND** Clear filters restores the full plan

### Requirement: A Team timeline expands an initiative to its children

A Team board's timeline SHALL list its initiatives on their own rows and SHALL offer an expand
control when an initiative has descendants. It SHALL start with children folded away; expanding
SHALL show dated descendants — nested initiatives and cards — on indented rows with guides, and
collapsing SHALL hide them again. Opening a child row SHALL open its item panel, where its dates
can be changed.

#### Scenario: A Team board's timeline

- **WHEN** a person opens a Team board's timeline
- **THEN** each scheduled initiative keeps its own row
- **AND** its descendants are folded away until it is expanded

#### Scenario: Expanding an initiative

- **WHEN** a person expands an initiative with dated child cards
- **THEN** the child cards appear on indented rows beneath it with their dates
- **AND** opening a child row opens its panel, where its dates can be adjusted

#### Scenario: Collapsing an initiative

- **WHEN** a person collapses the initiative
- **THEN** its child rows disappear
- **AND** the initiative's own row and bar remain

### Requirement: A single-day target reads as a milestone

A target window of one day SHALL label itself **Milestone** in its row and tooltip. A due-only
item remains a **Due** date diamond and a due date beside a target window stays a separate promise.

#### Scenario: Reading a single-day target

- **WHEN** an item has the same target start and end day
- **THEN** its frozen row and tooltip call it a Milestone with that day

### Requirement: Timeline groups, sorts and toggles label columns

The timeline SHALL offer grouping by hierarchy, board, primary owner, stage or priority, sorting
within groups by start date, end date, title or priority, and toggling label columns for dates,
board, type/kind, status, owner and progress. Non-hierarchy groupings SHALL flatten the filtered
entries beneath synthetic group headings; a matching descendant keeps its swimlane heading in
hierarchy mode. Group and sort choices SHALL NOT change the work.

#### Scenario: Grouping by stage

- **WHEN** a person chooses Stage grouping
- **THEN** the chart draws a synthetic heading per matching stage with its entries beneath
- **AND** changing the sort reorders entries inside each stage without writing anything

#### Scenario: Hiding a label column

- **WHEN** a person turns Progress off in Label columns
- **THEN** the frozen rows stop showing percentages
- **AND** the bars and dates stay in place

### Requirement: Timeline reading is addressable and savable

The timeline's scale, grouping, sort, filters, label columns and dependency visibility SHALL be
written into the page address and restored from it. Each filter choice SHALL carry its matching
count under every other active filter. The timeline SHALL save named readings per board in this
browser only, with Apply, Active marking, Update and Delete; corrupt stored entries SHALL be
skipped rather than breaking the view.

#### Scenario: Sharing a grouped reading

- **WHEN** a person copies a timeline link after grouping by stage, sorting by title and hiding a column
- **THEN** opening the link restores the scale, grouping, sort, filters, columns and dependency layer

#### Scenario: Saving and deleting a timeline view

- **WHEN** a person saves the current reading as a view, changes the chart and applies the saved view
- **THEN** the saved reading returns exactly
- **AND** deleting the active saved view clears the active timeline filters

### Requirement: Timeline filters show choice counts

Each timeline filter (board, owner, stage, priority) SHALL show how many entries match that choice
under every other active filter, ignoring the field's own filter. Search remains the text query
and warnings/done remain toggles.

#### Scenario: Reading a filter's counts

- **WHEN** a person opens the timeline filter panel with an owner filter active
- **THEN** owner choices count all entries while board, stage and priority choices respect the owner filter

### Requirement: Timeline colour lenses paint bars and carry a legend

The timeline SHALL offer a colour lens for stage (default), health, owner and board. The lens
SHALL paint every bar and milestone mark consistently and show a legend naming the values in
use; it SHALL be a reading only, never changing derived status, and SHALL survive in the page
address (`tlcolor`) and saved timeline views.

#### Scenario: Reading the health lens

- **WHEN** a person chooses Health in Colour by
- **THEN** bars with at-risk, watch or clear health paint in those tones
- **AND** the legend names those tones and the link carries `tlcolor=health`

#### Scenario: Owner lens on a plan with unassigned work

- **WHEN** a person chooses Owner in Colour by
- **THEN** each primary owner gets a stable palette colour and unassigned work reads Unassigned in the legend

### Requirement: Timeline dependency layers narrow and keep hidden endpoints visible

The timeline SHALL offer a conflicts-only toggle that hides clear dependency lines and notices
while leaving the underlying wait-for `ItemLink`s untouched. A dependency whose endpoint is in a
collapsed lane or scrolled outside the visible axis SHALL show a compact notice naming both
items; selecting the notice SHALL open the same dependency detail as the line. Dependency
visibility and the conflicts-only choice SHALL survive in the page address (`tldeps`,
`tlconflict`) and saved timeline views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line is replaced by a compact notice naming the pair as hidden
- **AND** pressing the notice opens the dependency detail

### Requirement: Timeline schedule changes go through one validated seam

Schedule changes SHALL be computed in whole calendar days, keep `targetStartDate <= targetEndDate` (clamping a resize at the opposite edge) and leave due dates independent. One atomic store action SHALL validate every target before writing, refuse malformed days, reversed windows, archived items, leases and roles without `item.write`, announce why, log each date and use the normal sync/offline queue. A single-day target stays the milestone convention; clearing is explicit.

#### Scenario: Moving a span

- **WHEN** a person drags a writable span two days later
- **THEN** both target dates move two days and the due date stays put
- **AND** each changed date is logged and queued like any other accepted field edit

#### Scenario: Resizing through the opposite edge

- **WHEN** a person drags a start edge beyond its target end
- **THEN** the start clamps to the end day instead of writing a reversed window

#### Scenario: An atomic refusal

- **WHEN** a batch contains a reversed window, an archived item or a locked item
- **THEN** no item in the batch changes and the reason is announced

### Requirement: Timeline bars, milestones and due markers edit dates directly

Where the person may write the item, the timeline SHALL allow dragging a span body to move it, edge handles to resize, a milestone or due marker to move its date, and an unscheduled item's **Schedule** control onto a day as a one-day target. Derived bars SHALL NOT drag; clicking still opens the item. A date editor SHALL edit target and due dates, **Mark as milestone** and **Clear dates** by mouse, keyboard or touch. Local **Undo**/**Redo** steps recent changes; read-only work shows no handles.

#### Scenario: Editing a date without the drawer

- **WHEN** a person opens the date editor from a bar and saves new target dates
- **THEN** the bar and row update, the item drawer does not open, and Undo restores the prior dates

#### Scenario: Dropping an unscheduled item

- **WHEN** a person drags an unscheduled item's Schedule control onto a day
- **THEN** the item receives a one-day target on that day and leaves the unscheduled tray

#### Scenario: A read-only item

- **WHEN** the person lacks write permission or another tab holds the item
- **THEN** bars show no edit handles and the store refuses any scheduling write with a reason

### Requirement: Dependencies are authored on the timeline

A writable bar SHALL offer a link handle; dragging it onto another bar SHALL add a wait-for
`ItemLink` from the dragged blocker to the target dependent only when `canDepend` accepts the
pair. Selecting a dependency line or hidden notice SHALL show its detail, and editable endpoints
SHALL offer **Remove dependency**. No second dependency table or status field SHALL be created,
and conflict colouring SHALL re-evaluate from the updated links immediately.

#### Scenario: Linking two bars

- **WHEN** a person drags a bar's link handle onto another bar
- **THEN** a wait-for link is stored, logged on the dependent and drawn on the chart

#### Scenario: Refusing an invalid link

- **WHEN** the drag would link an item to itself, a parent or descendant, or close a cycle
- **THEN** no link is created and the reason is announced

#### Scenario: Removing a dependency

- **WHEN** a person selects a line and presses Remove dependency
- **THEN** the link leaves the workspace and the chart, and the removal is logged

### Requirement: Timeline critical path and float are derived readings

From target windows and wait-for links the timeline SHALL derive earliest/latest dates, total/free float and critical links: calendar days inclusive, a single-day target as one point with a next-day boundary, due dates ignored, missing dates reported and cycles refused. The Critical path lens SHALL mark critical bars/links rose, draw dashed float for the rest, explain itself and name incomplete links without writing work; it lives in `tlcritical` and saved views.

#### Scenario: Reading the controlling chain

- **WHEN** a person turns Critical path on
- **THEN** critical bars and links are marked and non-critical bars with float carry a dashed float bar
- **AND** the legend names both and the address says `tlcritical=1`

#### Scenario: Missing dates

- **WHEN** a dependency touches an item with no target dates
- **THEN** the pass reports that link as incomplete and the legend names the missing item

### Requirement: Dependency cascade is opt-in and atomic

The timeline SHALL offer an opt-in Reschedule dependents setting (default off). Dragging a blocker with it on SHALL preview ghost bars and conflicts: Backlog/Not Started dependents shift forward preserving duration, In Progress/Done work stays fixed as a conflict, and Alt/Option moves only the dragged item. Cascade commits as one atomic `setSchedule` batch, leaves due dates untouched and refuses all changes if any target is uneditable; the setting lives in `tlcascade` and saved views.

#### Scenario: Sliding a blocker

- **WHEN** a person drags a blocker later with Reschedule dependents on
- **THEN** ghost bars preview unstarted dependents shifting and their patches commit in the same batch

#### Scenario: Started dependent conflict

- **WHEN** a dependent is In Progress or Done and would overlap the moved blocker
- **THEN** it stays fixed and the preview reports the conflict

### Requirement: Timeline supports multi-select and keyboard scheduling

Shift-click SHALL select or deselect editable bars, the chart SHALL show the selection count and
a clear-selection action, and dragging any selected bar SHALL move the whole selection in one
atomic batch with one undo entry. A focused bar, milestone, due marker or resize handle SHALL
move or resize by one day with ←/→ (with the cascade rule when enabled). Read-only or locked work
SHALL offer no selection or handles.

#### Scenario: Moving a selection

- **WHEN** a person shift-clicks two bars and drags one a day later
- **THEN** both move together and one Undo restores both

#### Scenario: Keyboard nudge

- **WHEN** a focused span receives ArrowRight
- **THEN** its target window moves one day later and the change is logged and undoable

### Requirement: Timeline reading can be copied and exported

**Copy link** SHALL copy the canonical complete timeline address (board, view, scale, grouping,
sort, filters, columns, dependency layer, critical path, cascade and colour lens) to the
clipboard. **Export CSV** SHALL download a read-only CSV of the filtered visible rows using the
chosen label columns, escaping commas, quotes and line breaks, without changing the workspace or
reading.

#### Scenario: Exporting the filtered view

- **WHEN** a person filters the timeline and chooses Export CSV
- **THEN** a CSV downloads with the selected columns and matching rows, and the plan is unchanged

#### Scenario: Sharing the reading

- **WHEN** a person copies the link and opens it elsewhere
- **THEN** the scale, filters, columns and lenses return

### Requirement: Scheduling can exclude weekends

The timeline SHALL offer an **Exclude weekends from scheduling** option (`tlweekdays`, saved in
timeline views). When enabled, the critical-path pass and dependency cascade SHALL use working-day
arithmetic: weekends are skipped for durations, next-day wait boundaries, float and cascade
shifts, and a weekend start normalizes to the next working day. The option SHALL NOT change stored
dates or hide the calendar's weekend columns.

#### Scenario: Friday finish, Monday start

- **WHEN** weekends are excluded and a blocker finishes on Friday before a dependent starts Monday
- **THEN** the dependency is tight with no weekend push

#### Scenario: Cascade past a weekend

- **WHEN** a moved blocker finishes before a weekend with an unstarted dependent on Friday
- **THEN** the dependent shifts to Monday in the atomic cascade batch

### Requirement: Timeline can expand or collapse every initiative group at once

The timeline SHALL offer **Expand all** and **Collapse all** buttons in the frozen column directly
below the Initiative header and above the initiative rows, with an aligned axis spacer. They SHALL
set every visible initiative group with children expanded or collapsed, including synthetic groups
from grouping, and update each group's chevron. Each SHALL be disabled when there is nothing to
change; state SHALL stay view-local and reset on a board change.

#### Scenario: Expanding a Team board's groups

- **WHEN** a person presses Expand all on a Team timeline whose initiatives are folded
- **THEN** every initiative's child rows appear and each group chevron is expanded
- **AND** Expand all becomes disabled and Collapse all becomes available

#### Scenario: Collapsing a Program board's groups

- **WHEN** a person presses Collapse all on a Program timeline
- **THEN** every swimlane's descendant rows fold away while its header stays
- **AND** pressing Expand all restores them

### Requirement: The timeline link handle offers a keyboard and touch picker

Activating a writable bar's link handle by click, touch tap, Enter or Space SHALL open a searchable
picker listing only the items `canDepend` accepts as dependents for that bar. Search SHALL match
title, board and type. Choosing an item SHALL add the same wait-for `ItemLink` the drag handle
writes and close the picker; Escape or Close SHALL dismiss it. Dragging the handle onto another bar
SHALL keep its existing preview and write behaviour.

#### Scenario: Linking from the keyboard

- **WHEN** a person focuses the link handle and presses Enter
- **THEN** the dependency picker opens with the source title and eligible items only
- **AND** choosing a candidate adds the wait-for link and closes the picker

#### Scenario: Dismissing the picker

- **WHEN** the picker is open and the person presses Escape
- **THEN** the picker closes without changing any dependency

#### Scenario: Dragging still works

- **WHEN** a person drags the link handle onto another bar
- **THEN** the existing preview and atomic link write run as before

### Requirement: Timeline rows can be reordered manually within a group

Sort within groups SHALL offer **Manual order**. In that mode rows inside a group SHALL offer
up/down buttons, Alt+↑/↓ on the focused row name, and a drag grip on a wide window. Reordering
SHALL change only view state, SHALL be stored in the URL (`tlorder`) and saved views, and SHALL
NOT write work.

#### Scenario: Moving a row down

- **WHEN** a person chooses Manual order and presses the down control on a row
- **THEN** that row swaps with its next sibling inside the group
- **AND** the URL carries the order and a reload keeps it

#### Scenario: Keyboard and drag

- **WHEN** a focused row name receives Alt+ArrowUp, or its drag grip is dragged one row down
- **THEN** the row moves one place in the manual order

### Requirement: Timeline group expansion is addressable and saved

Explicit group expansion and collapse choices SHALL be stored in the URL (`tlopen` for expanded
groups, `tlclosed` for collapsed groups) and in saved timeline views, restored on reload and from
a shared link, and reset when the board changes. Groups without an explicit choice SHALL keep
their board's default state.

#### Scenario: Reloading an expanded Team group

- **WHEN** a person expands an initiative on a Team timeline and reloads the page
- **THEN** the group stays expanded and the URL carries `tlopen` for that group

#### Scenario: Saved view with groups collapsed

- **WHEN** a person saves a view with groups collapsed and applies it later
- **THEN** those groups restore collapsed
