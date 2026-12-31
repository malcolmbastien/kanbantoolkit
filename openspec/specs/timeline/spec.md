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

A Program board's swimlane SHALL include every non-archived descendant of its top-level initiative
that has a target start date, a target end date, or a due date, whether the descendant is an
initiative or a card. Descendants from other boards SHALL be included. An item SHALL NOT appear in
more than one swimlane.

#### Scenario: A team card below a nested initiative

- **WHEN** a card on a linked team board is a descendant of an initiative in the swimlane
- **THEN** the card appears on its own row beneath that initiative
- **AND** its board is named in the row

#### Scenario: An archived descendant

- **WHEN** a descendant is archived
- **THEN** it is absent from the swimlane
- **AND** its absence is counted on the swimlane heading as archived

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

When an item has a due date and a target date, and the due date falls before the target end — or
before the only target date when there is no end — the timeline SHALL give its bar and due marker
the warning treatment and show an amber **due before target** mark on its frozen row, named in its
tooltip and accessible text. A due date on or after the target end, or with no target date, keeps
ordinary treatment and changes no date, target window, status, rollup or section.

#### Scenario: The promise is before the planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its bar carries the warning accent
- **AND** its due marker carries the warning treatment
- **AND** its frozen row shows the amber warning mark with **due before target** in its tooltip and accessible text

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its bar keeps its ordinary treatment
- **AND** its due marker keeps the ordinary treatment
- **AND** the row shows no due-before-target warning mark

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

The timeline SHALL derive each initiative’s child window from its dated descendants: the earliest
start and the latest end, counting a descendant’s target start, target end and due date. An
archived branch SHALL NOT contribute. The child window SHALL NOT change the item’s own dates,
status, rollup or section, and SHALL NOT be stored.

#### Scenario: The work below starts before the initiative

- **WHEN** an initiative has its own target window and a descendant starts earlier
- **THEN** the initiative keeps its own bar
- **AND** a dashed range on its row extends to cover the child window

#### Scenario: The initiative has no dates of its own

- **WHEN** an initiative has no target or due date but has dated descendants
- **THEN** it is drawn as a dashed bar covering the child window
- **AND** its tooltip says it is rolled up from children, with no "from children" text in the row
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

The timeline SHALL offer search and filters for board, owner, stage, priority, card type, initiative category, tag, warnings-only and hide-done, with active result count and Clear filters. Filters narrow rows before layout without changing work; a matching descendant keeps its heading. Card type narrows cards, initiative category narrows swimlanes, tags match carried tags, and mismatches leave no work. Search matches title, description, board, type and stage.

#### Scenario: Searching the plan

- **WHEN** a person types words in the timeline search
- **THEN** only matching entries remain and their swimlanes stay as context
- **AND** the controls show the visible count against the total

#### Scenario: No matches

- **WHEN** the active search or filters match no work
- **THEN** the chart says no work matches these filters rather than claiming nothing is dated
- **AND** Clear filters restores the full plan

#### Scenario: Filtering by card type and initiative category

- **WHEN** a person chooses a card type or an initiative category in the filter panel
- **THEN** cards of another type drop while initiative headings remain context, and swimlanes of another category disappear
- **AND** the choice is carried by `tltype` or `tlcategory`

#### Scenario: Filtering by tag

- **WHEN** a person chooses a tag in the filter panel
- **THEN** only entries carrying that tag remain under the other filters
- **AND** the choice is carried by `tltag`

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

### Requirement: A single-day target reads as its date

A target window of one day SHALL show that day in its row and tooltip without a **Milestone**
label. A due-only item remains a **Due** date diamond and a due date beside a target window stays
a separate promise.

#### Scenario: Reading a single-day target

- **WHEN** an item has the same target start and end day
- **THEN** its frozen row and tooltip show that day without calling it a milestone

### Requirement: Timeline groups, sorts and toggles label columns

The timeline SHALL offer grouping by hierarchy, board, primary owner, stage or priority, sorting
within groups by start date, end date, title or priority, and toggling label columns for dates,
board, type/category, status, owner and progress. Non-hierarchy groupings SHALL flatten the filtered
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

Each timeline filter (board, owner, stage, priority, card type, initiative category and tag) SHALL show how many entries match that choice under every other active filter, ignoring the field's own filter. Search remains the text query and warnings/done remain toggles; no-category counts initiatives with no category.

#### Scenario: Reading a filter's counts

- **WHEN** a person opens the timeline filter panel with an owner filter active
- **THEN** owner choices count all entries while board, stage and priority choices respect the owner filter

#### Scenario: Card type and category counts

- **WHEN** a person reads the card-type or initiative-category filter choices
- **THEN** each choice shows its matching entry count under the other active filters

#### Scenario: Tag counts

- **WHEN** a person reads the tag filter choices
- **THEN** each tag shows how many entries carrying it match the other active filters

### Requirement: Timeline colour lenses paint bars and carry a legend

The timeline SHALL offer colour lenses for stage (default), health, owner and board. A lens SHALL paint bars and milestone marks consistently and show a legend naming its values; it is a reading only, never changing derived status, and lives in the address (`tlcolor`) and saved views. The stage lens SHALL use board root column header tints and dark ink, and frozen-column stage dots SHALL share the Stage legend swatch's fill and border.

#### Scenario: Reading the health lens

- **WHEN** a person chooses Health in Colour by
- **THEN** bars with at-risk, watch or clear health paint in those tones
- **AND** the legend names those tones and the link carries `tlcolor=health`

#### Scenario: Owner lens on a plan with unassigned work

- **WHEN** a person chooses Owner in Colour by
- **THEN** each primary owner gets a stable palette colour and unassigned work reads Unassigned in the legend

#### Scenario: Stage lens matches the board columns

- **WHEN** a person reads a stage-coloured Timeline bar or legend swatch
- **THEN** Backlog, Not Started, In Progress and Done use the same tint behind dark ink as the board columns
- **AND** the colours follow the active light or dark theme

#### Scenario: Initiative dots match the Stage legend

- **WHEN** a person compares a frozen-column initiative dot with the Stage legend swatch for its stage
- **THEN** both use the same fill and border colour

### Requirement: Timeline dependency layers show and narrow

The timeline SHALL offer a show/hide dependency toggle and conflicts-only toggle in the reading toolbar, the legend beside the toggle and its position fixed. The toggle SHALL show how many dependencies are drawable and disable with no legend at zero. Conflicts-only hides clear lines without touching `ItemLink`s; hidden endpoints show no notice, list or menu. Choices live in `tldeps`, `tlconflict` and saved views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line disappears
- **AND** no hidden-dependency control, notice or detail bar appears

#### Scenario: An off-screen endpoint on the same board

- **WHEN** both endpoints live on the same board and the current zoom or scroll puts one off screen
- **THEN** the visible line layer updates with no hidden-dependency control or notice

#### Scenario: No hidden dependencies

- **WHEN** every dependency endpoint is in the visible axis and no lane holding an endpoint is collapsed
- **THEN** no hidden-dependency control is shown

#### Scenario: Dependency reading controls stay together

- **WHEN** Dependencies is shown on the Timeline
- **THEN** its toggle and sequence-clear/dates-overlap legend sit together in the reading toolbar
- **AND** the toggle is not beside the Today and scale controls

#### Scenario: Toggle position stays fixed

- **WHEN** a person activates or deactivates Dependencies so the legend appears or disappears
- **THEN** the Dependencies toggle keeps the same position

#### Scenario: Nothing to show

- **WHEN** no dependency line is drawable in the current view
- **THEN** the Dependencies toggle shows a count of zero and is disabled
- **AND** no dependency legend is shown

### Requirement: Timeline critical path and float are derived readings

From target windows and wait-for links the timeline SHALL derive earliest/latest dates, total/free float and critical links: calendar days inclusive, a single-day target as one point with a next-day boundary, due dates ignored, missing dates reported and cycles refused. The Critical path lens SHALL mark critical bars/links rose, draw dashed float for the rest, explain itself and name incomplete links without writing work; it lives in `tlcritical` and saved views.

#### Scenario: Reading the controlling chain

- **WHEN** a person turns Critical path on
- **THEN** critical bars and links are marked and non-critical bars with float carry a dashed float bar
- **AND** the legend names both and the address says `tlcritical=1`

#### Scenario: Missing dates

- **WHEN** a dependency touches an item with no target dates
- **THEN** the pass reports that link as incomplete and the legend names the missing item

### Requirement: Timeline reading can be copied and exported

**Copy link** SHALL copy the canonical complete timeline address (board, view, scale, grouping, sort, filters including type, category and tag, columns, dependency layer, critical path and colour lens) to the clipboard. **Export CSV** SHALL download a read-only CSV of the filtered visible rows using the chosen label columns, escaping commas, quotes and line breaks, without changing the workspace or reading.

#### Scenario: Exporting the filtered view

- **WHEN** a person filters the timeline and chooses Export CSV
- **THEN** a CSV downloads with the selected columns and matching rows, and the plan is unchanged

#### Scenario: Sharing the reading

- **WHEN** a person copies the link and opens it elsewhere
- **THEN** the scale, filters, columns and lenses return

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

### Requirement: Timeline rows focus their bars from the label column

Every Timeline label row with a plotted bar SHALL offer a subtle focus control naming the item.
Activating it SHALL scroll the axis so that row's bar sits in the middle of the visible chart. The
chart SHALL NOT draw floating left or right edge indicators for off-screen bars.

#### Scenario: Focusing an off-screen bar

- **WHEN** a person activates the focus control on a label row whose bar is outside the visible axis
- **THEN** the axis scrolls so the bar is centred in view
- **AND** no floating edge indicator is drawn

#### Scenario: Reading the chart without bars

- **WHEN** a Timeline bar lies outside the current scroll slice
- **THEN** no floating left or right indicator appears over the chart

### Requirement: Timeline undated selection aligns the side drawer

Activating a swimlane's undated count SHALL align the side drawer with what is selected. A lane
with one undated item SHALL select that card, outline it alone and open its drawer. A lane with
several undated items SHALL highlight its undated cards, close any open drawer that does not show
one of them, and leave an open drawer that already shows one of them. Selecting an undated card
SHALL open that card's drawer and outline it alone.

#### Scenario: One undated item in the lane

- **WHEN** a person activates the undated count for a lane with one undated card
- **THEN** that card is outlined and its side drawer opens

#### Scenario: Several undated items in the lane

- **WHEN** a drawer shows an unrelated item and the person activates a lane with several undated
  cards
- **THEN** those cards are highlighted and the unrelated drawer closes

#### Scenario: Selecting an undated card

- **WHEN** a person selects one of the undated cards
- **THEN** that card is outlined alone and its side drawer opens

### Requirement: Timeline marks are described

The Timeline SHALL show a named **Marks** group naming the target window, single-day target, due date and dashed rolled-up-from-children mark. Derived rows SHALL keep the rolled-up explanation in their tooltip.

#### Scenario: Reading the marker legend

- **WHEN** a person reads the Timeline marks group
- **THEN** it names the target window, single-day target, due date and dashed rolled-up mark

#### Scenario: Reading a rolled-up initiative

- **WHEN** an initiative has no own dates but dated descendants
- **THEN** its marker is dashed and its tooltip says it is rolled up from children

### Requirement: Critical path can exclude weekends

The timeline SHALL offer an **Exclude weekends from scheduling** option (`tlweekdays`, saved in timeline views). When enabled, the critical-path pass SHALL use working-day arithmetic for durations, next-day boundaries and float; weekends SHALL NOT be hidden from the calendar, and stored dates SHALL NOT change.

#### Scenario: Friday finish, Monday start

- **WHEN** weekends are excluded and a blocker finishes on Friday before a dependent starts Monday
- **THEN** the dependency is tight with no weekend push

#### Scenario: Weekend float

- **WHEN** weekends are excluded and a task finishes on Friday with two working days of float
- **THEN** its float ends on Tuesday rather than the weekend

### Requirement: Timeline date fields edit inline on rows

Every dated Timeline row SHALL show **Target start**, **Target end** and **Due date** date fields directly in the frozen column, saving valid changes immediately through the validated schedule seam. Invalid windows SHALL show a reason and leave stored dates unchanged. Read-only or locked fields SHALL be disabled. A narrow phone window SHALL keep a compact date sheet opened by tapping a bar.

#### Scenario: Editing a date inline

- **WHEN** a person changes a row's target or due date field
- **THEN** the change saves immediately and the bar and row update
- **AND** no popup or side drawer opens

#### Scenario: Invalid window inline

- **WHEN** a person enters a target start after the target end
- **THEN** the row shows that target start cannot be after target end and stored dates do not change

#### Scenario: Read-only inline fields

- **WHEN** the person cannot edit the item or another tab holds it
- **THEN** the inline fields are disabled

#### Scenario: Narrow window

- **WHEN** a narrow window hides the inline fields
- **THEN** tapping a bar opens the compact date sheet

### Requirement: Timeline drawer opens deliberately

The Timeline side drawer SHALL open only from an item's label title, a bar or marker click, or an undated row title. Editing an inline date field and clicking row background SHALL NOT open it. The Timeline SHALL NOT show drag scheduling, resize handles, hover link or calendar actions, selection, undo/redo, cascade controls or link authoring; dependency lines remain selectable for read-only detail.

#### Scenario: Editing inline keeps the drawer closed

- **WHEN** a person edits a date field on a Timeline row
- **THEN** the side drawer stays closed and no popup opens

#### Scenario: Opening details deliberately

- **WHEN** a person clicks an editable label title or a bar or marker
- **THEN** the item's side drawer opens
- **AND** no drag, resize or link handle is shown

#### Scenario: Reading a dependency line

- **WHEN** a person selects a dependency line
- **THEN** its detail names both items and their sequence or overlap
- **AND** the timeline offers no link or remove action

### Requirement: Timeline undated rows edit inline

Undated work SHALL NOT be given an axis position. Top-level swimlanes SHALL count dated, undated and archived descendants (hidden dated rows when folded). **Items with no dates** SHALL be a bottom Timeline section of rows naming title, issue type, parent and status with inline date fields, committing together when focus leaves, with no helper copy or Schedule control. A lane's undated count highlights its rows, scrolls the first into view and focuses its first date field.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one child with neither a target date nor a due date
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no dates

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date or a due date
- **THEN** the initiative appears in the bottom Items with no dates section
- **AND** it is not drawn as a swimlane on the axis

#### Scenario: Dating an undated child

- **WHEN** a person fills target dates in the inline fields of an undated row and focus leaves the row
- **THEN** the row receives those dates, leaves the bottom section and gains its chart row
- **AND** its swimlane heading's counts update

#### Scenario: Jumping to undated work

- **WHEN** a person activates the undated count on a swimlane heading
- **THEN** that lane's undated rows are highlighted and the first scrolls into view
- **AND** its first date field takes focus

#### Scenario: Reading an undated row

- **WHEN** a person reads a row in the Items with no dates section
- **THEN** its issue type, parent, status and inline date fields are visible
- **AND** clicking its title opens the drawer while editing its fields does not

### Requirement: Timeline reads delivery work only

The Timeline SHALL include only work placed in a board's delivery flows. A discovery option, whatever its dates, SHALL NOT appear as a swimlane, row, bar, milestone or entry in the **Items with no dates** tray, and SHALL NOT affect dated, undated or archived counts. Discarding a discovery option SHALL NOT change the Timeline.

#### Scenario: A dated discovery option

- **WHEN** an option in Explore has target start, target end and due dates
- **THEN** Timeline draws no row or marker for it
- **AND** the option is absent from the Items with no dates tray

#### Scenario: Discovery work below an initiative

- **WHEN** an item placed in a discovery flow is a descendant of a top-level initiative
- **THEN** the swimlane omits it and its counts do not include it

#### Scenario: An abandoned option

- **WHEN** an option is discarded from discovery
- **THEN** the Timeline and its archived counts are unchanged

### Requirement: Timeline label metadata sits inline on the title line

Every Timeline label row SHALL show its metadata inline on the title line with the inline date
fields beneath and no separate metadata row. A dated label row SHALL be 76px high. The stage dot
carries status through its tooltip and accessible name; type/category is a compact coloured mark
with accessible text; board, owner and swimlane counts sit inline, with the undated jump control.

#### Scenario: Reading metadata on a label row

- **WHEN** a person reads a Timeline label row
- **THEN** its title and metadata share the first line and its date fields sit beneath
- **AND** no separate metadata line is drawn below the dates
- **AND** the row is 76px high

#### Scenario: The warning and type remain available

- **WHEN** a row has a card type or initiative category, an off-board placement or a due date before its target
- **THEN** the type/category mark and accessible label, board name and amber warning mark appear on the title line
- **AND** the warning mark's tooltip and accessible text say due before target

### Requirement: Timeline ignores out-of-range stored dates

The Timeline SHALL treat a stored out-of-range or malformed date as undated instead of building
its axis or windows from it. An item whose dates are all invalid SHALL appear in **Items with no
dates** with empty date fields so it can be corrected, and the page SHALL remain responsive.

#### Scenario: Entering an out-of-range date in the timeline

- **WHEN** a person types `9999-12-31` into a timeline date field
- **THEN** the row shows the range reason
- **AND** the stored date is unchanged and the timeline does not freeze
- **AND** reloading returns the timeline at its previous date

#### Scenario: A stored out-of-range date from an older build

- **WHEN** a stored item carries `9999-12-31` in its target dates and the timeline opens
- **THEN** the axis uses the valid dates only
- **AND** if it has no other dates the item appears under **Items with no dates** with empty fields
