## ADDED Requirements

### Requirement: Today is a named workspace view

The app SHALL offer a Today view named by `view=today` in the URL and restored on reload and
back/forward. It SHALL be reachable from the workspace navigation, the command palette and the
phone's More sheet. Leaving an unsaved board design to open Today SHALL ask for confirmation.

#### Scenario: Opening Today

- **WHEN** a person opens `/app?view=today`
- **THEN** the Today heading and panels are visible
- **AND** the URL still names `view=today`

#### Scenario: Today from a board

- **WHEN** a person chooses Today from a board
- **THEN** the Today view opens
- **AND** a board's open side panels do not remain over it

#### Scenario: An unsaved board design

- **WHEN** a person in Edit layout chooses Today
- **THEN** the leave-design confirmation appears before anything changes

### Requirement: Today shows a derived workspace pulse and deadlines

Today SHALL show counts for open cards, work due this week, overdue work and blocked work, and SHALL
group dated open work into Overdue, Today, Tomorrow and This week. Every count and group SHALL be
derived from the current graph, count an item once across boards, and exclude archived and done
work. The view SHALL NOT store any new field or status.

#### Scenario: Work counts once across boards

- **WHEN** a card is placed on more than one active board
- **THEN** Today counts it once
- **AND** a done or archived card is absent from open and deadline groups

#### Scenario: Due dates use the shared rules

- **WHEN** an open card or initiative is due today, tomorrow, later this week or in the past
- **THEN** it appears in the matching Today deadline group
- **AND** a due date beyond the week is not named in those groups

### Requirement: Today shows the current person's work

Today SHALL show the current person's assigned work in Upcoming, Overdue and Completed groups,
using the same My work reading as the My work drawer. A row SHALL open the card on its board. A
signed-in person SHALL be the account's person; the demo SHALL offer a picker for whose work to
show. The section SHALL offer a way to open the full My work drawer.

#### Scenario: A person has assigned work

- **WHEN** the current person is assigned an open card and a completed card
- **THEN** Today lists the open card under Upcoming and the completed card under Completed
- **AND** choosing either opens the card on its board

#### Scenario: Nothing is assigned

- **WHEN** the current person has no assigned work
- **THEN** Today says so without showing an empty list as data

### Requirement: Today gathers watches, recent boards and board attention

Today SHALL show updates on watched cards from the inbox newest first, with unread state, a way to
mark all read and rows that open the card on its board. It SHALL show recent boards opened in this
browser for quick access, including starred boards. It SHALL show active boards needing attention
with derived signal counts, each opening that board. When a section has no data, it SHALL say what
will appear there.

#### Scenario: A watched card changes

- **WHEN** a watched card has a new inbox row
- **THEN** Today shows the update with its unread state
- **AND** choosing the row opens the card on its board

#### Scenario: Recent boards

- **WHEN** a person opens a board and then opens Today
- **THEN** that board appears under Recent boards
- **AND** choosing it opens the board

#### Scenario: No watches or recent boards

- **WHEN** there are no watched updates or recent boards
- **THEN** each section explains how its rows will appear
