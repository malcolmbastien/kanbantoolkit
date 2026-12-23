## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Today's chrome stays concise

Today's header SHALL show the date alone, without a tagline. The **My work** heading SHALL say
only **Your assigned work across boards**, and the default review summary SHALL say **All issues ·
N items** without naming the planned-start order. Empty **Watched cards** and **Watched updates**
sections SHALL say only **Watch a card from its Overview panel** and **Watch a card or
initiative**, with no trailing explanation.

#### Scenario: Opening Today

- **WHEN** a person opens Today with no watches
- **THEN** the header shows the date without the one-reading tagline
- **AND** the My work heading omits the signal instruction
- **AND** the default summary omits "by planned start"
- **AND** the watched empty states omit their trailing explanation sentences
