# workspace-today Specification

## Purpose

Defines the Today view: the interactive personal pulse, My work ordered by planned start, the watched-cards
table, watched activity updates and recent boards for the current person's assigned or watched work.

## Requirements

### Requirement: Today opens from the workspace dashboard

The app SHALL offer a Today view named by `view=today` in the URL and restored on reload and
back/forward. It SHALL be reachable from the **Today** entry in the shared workspace rail on
Workspace Home, Today, Files and Workspace settings, apart from the board actions, and from the
**Today** command in the command palette. It SHALL NOT be offered from the top bar or the phone's
**More** sheet.

#### Scenario: Opening Today

- **WHEN** a person opens `/app?view=today`
- **THEN** the Today heading and panels are visible
- **AND** the URL still names `view=today`

#### Scenario: Today from Workspace Home

- **WHEN** a person opens Workspace Home and chooses Today in its workspace rail
- **THEN** the Today view opens
- **AND** a board's open side panels do not remain over it

#### Scenario: Today from the command palette

- **WHEN** a person chooses Today in the command palette
- **THEN** the Today view opens

#### Scenario: Not in the chrome

- **WHEN** a person looks at the top bar or the phone's More sheet
- **THEN** no Today entry is offered there
- **AND** a board Dashboard offers no Today entry

### Requirement: Today shows the current person's work

Today SHALL list the current person's assigned open work in its **Items to review** table, using the same My work reading as the My work drawer and ordering rows by planned start with undated work last. Resolved work SHALL NOT be listed. A signed-in person SHALL be the account's person; the demo SHALL offer a picker for whose work to show. The section SHALL offer a way to open the full My work drawer.

#### Scenario: A person has assigned work

- **WHEN** the current person is assigned an open card and a completed card
- **THEN** Today lists the open card in its Items to review table and omits the completed card

#### Scenario: Nothing is assigned

- **WHEN** the current person has no assigned work
- **THEN** Today says so without showing an empty list as data

### Requirement: Today gathers watched updates and recent boards

Today SHALL show an activity-feed-style list of updates for currently watched items, newest first,
with the actor, what changed, board/column context, time and rows that open the card on its board.
It SHALL show only activity updates for currently watched items and SHALL NOT show inbox unread
dots or a **Mark all read** control here. It SHALL show recent boards opened in this browser for
quick access, including starred boards. Empty sections SHALL say how to add one or what will appear there.

#### Scenario: A watched card changes

- **WHEN** a watched card has a new activity update
- **THEN** Today shows the update as an activity feed row
- **AND** choosing the row opens the card on its board

#### Scenario: Unwatching removes updates

- **WHEN** a person stops watching a card
- **THEN** its rows leave the watched cards table
- **AND** its updates leave the watched updates feed

#### Scenario: Recent boards

- **WHEN** a person opens a board and then opens Today
- **THEN** that board appears under Recent boards
- **AND** choosing it opens the board

#### Scenario: No watches or recent boards

- **WHEN** there are no watched updates or recent boards
- **THEN** each section explains how to add one or what will appear

### Requirement: Today lists watched cards in a manageable table

Today SHALL render a **Watched cards** table listing every watched item with its card, board,
column and due date where known. Choosing a card SHALL open it on its board. Each row SHALL offer
**Stop watching**, which removes it from the watch list. A missing card SHALL still be removable,
and an empty list SHALL say how to watch a card.

#### Scenario: A watched card appears in the table

- **WHEN** a person watches a card and opens Today
- **THEN** the Watched cards table lists the card with its board, column and due context
- **AND** its **Stop watching** button removes it from the table

#### Scenario: No watched cards

- **WHEN** nobody has watched any cards
- **THEN** the Watched cards section explains how to add a card

### Requirement: Recent boards lead Today

Today SHALL show its **Recent boards** panel above **My work**, directly under the Today header, so
busier sections cannot push it off-screen. The panel SHALL list at most six recent boards, newest
first, and SHALL NOT draw a count beside the heading or a “more recent” row for additional stored
visits. It SHALL keep its open action and empty-state explanation, with entries laid out compactly
across the available width.

#### Scenario: Recent boards comes first

- **WHEN** a person opens Today with recent boards recorded in this browser
- **THEN** the Recent boards heading sits above the My work heading
- **AND** choosing a recent board opens that board

#### Scenario: More than six recent boards

- **WHEN** a person has more than six valid recent boards recorded in this browser
- **THEN** Recent boards lists only the six newest
- **AND** no count pill beside Recent boards and no “more recent” row are drawn

### Requirement: Today shows an assigned-work pulse

Today SHALL show counts for open high-priority work (urgent and high priority), work due this
week, overdue work and blocked work among the current person's assigned My work entries. Every
count SHALL come from those same assigned entries, count an item once across boards, and exclude
archived and done work. Today SHALL NOT show a Deadlines panel or a Boards needing attention
panel, and SHALL NOT store any new field or status.

#### Scenario: Assigned work is counted

- **WHEN** the current person is assigned a high-priority blocked card and another card due this week
- **THEN** Today's pulse includes both cards
- **AND** a watched card that is not assigned is absent from the pulse

#### Scenario: High Priority counts both urgent and high

- **WHEN** an open assigned issue is urgent or high priority
- **THEN** the High Priority pulse tile counts it once
- **AND** medium, low and unprioritised work, and done or archived work, are not counted

#### Scenario: Overdue agrees with the My work tab

- **WHEN** the current person's My work table lists two overdue cards
- **THEN** the Overdue pulse card also shows 2

#### Scenario: Work counts once across boards

- **WHEN** an assigned card is placed on more than one active board
- **THEN** Today counts it once
- **AND** a done or archived card is absent from the counts

### Requirement: Today omits the Start column

The **My work** and **Watched cards** tables SHALL NOT show a **Start** column or any row's planned
start date. **My work** SHALL show Item, Priority, Status, Due, Signals and Open; **Watched cards**
SHALL show Card, Board, Column, Due and Following. Open My work rows SHALL remain ordered by
planned start date with undated work last.

#### Scenario: My work columns

- **WHEN** the current person opens Today and has assigned work
- **THEN** My work shows Item, Priority, Status, Due, Signals and Open
- **AND** no Start column or planned-start value is drawn

#### Scenario: Watched cards columns

- **WHEN** a watched card appears in the Watched cards table
- **THEN** the table shows Card, Board, Column, Due and Following
- **AND** no Start column or planned-start value is drawn

### Requirement: Today's pulse filters My work with Open issues

My work SHALL lead its tiles with an **Open issues** button counting every open assigned issue and
pressed when no signal filter is active, then four signal cards (**High Priority**, **Due this
week**, **Overdue**, **Blocked**) with a pressed state. Choosing a signal SHALL filter the table
and show **Clear filter**; choosing the signal again, **Clear filter**, or **Open issues** SHALL
restore the full list, and a signal count SHALL equal its filtered list length.

#### Scenario: Filtering from a pulse card narrows the table

- **WHEN** a person chooses **High Priority** above My work
- **THEN** the card is marked pressed and My work lists only urgent and high priority open work
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: Clearing the filter restores open work

- **WHEN** the person presses **Clear filter** or chooses the active pulse card again
- **THEN** the full open-work table returns, ordered by planned start
- **AND** no filter is marked pressed

#### Scenario: Open issues returns to the full list

- **WHEN** a signal filter is active and the person presses **Open issues**
- **THEN** the full open-work table returns and **Open issues** is marked pressed
- **AND** the signal card is no longer pressed

### Requirement: My work shows four signal tiles above a review table

Today's **My work** section SHALL present **Open issues** followed by **High Priority**, **Due this
week**, **Overdue** and **Blocked** as a row of count tiles, followed by an **Items to review**
summary strip and a table of assigned work. It SHALL NOT draw an Upcoming, Overdue or Completed
tab row. Choosing a tile SHALL narrow the table.

#### Scenario: The four-signal review table

- **WHEN** the current person has assigned work and opens Today
- **THEN** My work shows Open issues followed by exactly the four signal tiles above an Items to review table
- **AND** no signals beyond those four are offered
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: A signal narrows the table

- **WHEN** a person chooses **Overdue**
- **THEN** the table shows only assigned overdue work, with **Overdue** badges
- **AND** no tab row is drawn

### Requirement: The My work review table names each item's facts

Each row in the My work table SHALL show the item's type, title and board, priority, column with its
stage colour, due date, signal badges and an **Open** control. Signal badges SHALL be limited to
**Blocked**, **Overdue** and **Due this week**.

#### Scenario: Table facts

- **WHEN** the current person has assigned work and opens Today
- **THEN** each row names its priority, column, due date and any of the three signal badges

#### Scenario: Open from the table

- **WHEN** a person chooses an item or its Open control
- **THEN** the item opens in the drawer on Today, or on its board for Open

### Requirement: Today's chrome stays concise

Today's header SHALL show the date alone, without a tagline. The **My work** heading SHALL say
only **Your assigned work across boards**, and the default review summary SHALL say **Open issues ·
N items** without naming the planned-start order. Empty **Watched cards** and **Watched updates**
sections SHALL say only **Watch a card from its Overview panel** and **Watch a card or
initiative**, with no trailing explanation.

#### Scenario: Opening Today

- **WHEN** a person opens Today with no watches
- **THEN** the header shows the date without the one-reading tagline
- **AND** the My work heading omits the signal instruction
- **AND** the default summary omits "by planned start"
- **AND** the watched empty states omit their trailing explanation sentences

### Requirement: My work rows open the drawer on Today

Choosing a My work row or its title SHALL open the item's side drawer on Today without leaving Today.
The row's **Open** control SHALL instead navigate to the item's board and open it there. While Today
remains behind it, the drawer SHALL use the item's own board for its controls.

#### Scenario: Opening a row stays on Today

- **WHEN** a person chooses a My work row or its title
- **THEN** the item's side drawer opens over Today and the view stays on Today

#### Scenario: Open goes to the board

- **WHEN** a person chooses the row's **Open** control
- **THEN** the item opens on its board

### Requirement: Today wears the shared workspace shell

Today SHALL sit inside the shared workspace rail with Today current. Recent boards SHALL use the
shared board-kind badges in a compact three-column grid. The My work pulse SHALL render as five
tinted reading cells above the review table, and Watched cards and Watched updates SHALL stay in
the two-column layout.

#### Scenario: Reading Today beside the rail

- **WHEN** a person opens Today
- **THEN** the rail is visible with Today marked as current
- **AND** each Recent boards entry carries a separate Team, Program or Portfolio kind badge

#### Scenario: The pulse reads as cells

- **WHEN** the current person has assigned work
- **THEN** Open issues, High Priority, Due this week, Overdue and Blocked are shown as five compact reading cells
- **AND** choosing a cell still narrows the Items to review table

### Requirement: Today's rail entry counts assigned work

The Today entry in the workspace rail SHALL show the current person's count of open assigned issues
and a second red count of those that are overdue or blocked. Both SHALL derive from the same
assigned work Today's My work table shows, and the red count SHALL be omitted when none exist.

#### Scenario: Today's rail counts agree with My work

- **WHEN** a person with assigned open work opens the workspace
- **THEN** the Today rail entry shows the same open-issues count as the Open issues cell
- **AND** a red number shows how many of those issues are overdue or blocked

### Requirement: High Priority carries a soft priority accent

Today's **High Priority** pulse tile SHALL carry a soft warm accent distinct from the neutral
**Open issues** tile and from the red warning surface used for **Overdue** and **Blocked**. The
accent SHALL not turn the tile into a red warning, and its pressed state SHALL keep a matching
priority-toned ring.

#### Scenario: Reading the High Priority tile

- **WHEN** Today shows the Open issues, High Priority, Due this week, Overdue and Blocked tiles
- **THEN** High Priority has a soft warm surface and icon accent
- **AND** its background differs from Open issues and from the red Overdue and Blocked warning tiles
