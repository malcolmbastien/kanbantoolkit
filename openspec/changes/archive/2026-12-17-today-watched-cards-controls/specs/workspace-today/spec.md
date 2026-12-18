## MODIFIED Requirements

### Requirement: Today gathers watched updates and recent boards

Today SHALL show an activity-feed-style list of updates for currently watched items, newest first,
with the actor, what changed, board/column context, time and rows that open the card on its board.
It SHALL show only activity updates for currently watched items and SHALL NOT show inbox unread
dots or a **Mark all read** control here. It SHALL show recent boards opened in this browser for
quick access, including starred boards. When a section has no data, it SHALL say what will appear
there.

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
- **THEN** each section explains how its rows will appear

## ADDED Requirements

### Requirement: Today lists watched cards in a manageable table

Today SHALL render a **Watched cards** table listing every watched item with its card, board,
column, planned start and due date where known. Choosing a card SHALL open it on its board. Each
row SHALL offer **Stop watching**, which removes it from the watch list. A missing card SHALL still
be removable, and an empty list SHALL say how to watch a card.

#### Scenario: A watched card appears in the table

- **WHEN** a person watches a card and opens Today
- **THEN** the Watched cards table lists the card with its board, column, start and due context
- **AND** its **Stop watching** button removes it from the table

#### Scenario: No watched cards

- **WHEN** nobody has watched any cards
- **THEN** the Watched cards section explains how to add a card

### Requirement: Today's pulse filters My work

The four pulse cards (**Open cards**, **Due this week**, **Overdue**, **Blocked**) SHALL be buttons
with a pressed state. Choosing one SHALL filter the **My work** list to assigned or watched work
matching that card and show a **Clear filter** control; choosing it again or clearing SHALL restore
the normal My work tabs. The count on the card SHALL equal the filtered list length.

#### Scenario: Filtering from a pulse card

- **WHEN** a person chooses **Overdue** above My work
- **THEN** the card is marked pressed and My work lists the overdue assigned or watched work
- **AND** choosing **Overdue** again or **Clear filter** restores the tabs

### Requirement: My work Upcoming shows planned start dates

The **Upcoming** tab of My work SHALL show each item's planned start date (`targetStartDate`), or
say **No start date**, and SHALL order the tab by planned start date with undated work after dated
work.

#### Scenario: Upcoming rows show starts

- **WHEN** the current person has open work in Upcoming
- **THEN** each row names when the work is planned to start
- **AND** rows with earlier start dates come before later or undated work
