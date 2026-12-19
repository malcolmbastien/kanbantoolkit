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

### Requirement: The timeline stays read-only

Rows, bars, and the collapse control SHALL NOT reschedule or edit work. Opening a row SHALL open its item in the existing panel.

#### Scenario: Opening a child row

- **WHEN** a person activates a child row
- **THEN** the item's panel opens
- **AND** no date is written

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

### Requirement: The zoom control shows every step

The timeline zoom control SHALL show all available steps at once and SHALL mark the selected step. Choosing a step SHALL change the day width, and the selected step SHALL remain part of the page's address.

#### Scenario: Every step is visible

- **WHEN** a person reads the timeline header
- **THEN** Compact, Normal and Wide are all offered
- **AND** the current one is marked selected

#### Scenario: Choosing a step

- **WHEN** a person chooses Wide
- **THEN** a day is drawn at the wide width
- **AND** the address names the wide step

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

### Requirement: A Team or Portfolio timeline expands an initiative to its children

A Team or Portfolio board's timeline SHALL list its initiatives on their own rows and SHALL offer an expand control when an initiative has descendants. It SHALL start with children folded away; expanding SHALL show dated descendants — nested initiatives and cards — on indented rows with guides, and collapsing SHALL hide them again. Opening a child row SHALL open its item panel, where its dates can be changed.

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

### Requirement: An empty timeline reads above the chart grid

When a timeline has initiatives but no dated work, its empty-state message SHALL be painted above
the day grid and weekend shading so the words remain whole and legible on the current-month axis.

#### Scenario: No dated work

- **WHEN** every initiative on the board has neither a target date nor a due date
- **THEN** the current-month axis draws with no bars and shows the empty message
- **AND** the message sits above the weekend columns and grid lines rather than behind them
