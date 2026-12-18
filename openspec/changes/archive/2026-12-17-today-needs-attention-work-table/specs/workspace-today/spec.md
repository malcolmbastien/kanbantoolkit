## ADDED Requirements

### Requirement: My work follows the Needs attention pattern

Today's **My work** section SHALL present its four signals — **Open cards**, **Due this week**,
**Overdue** and **Blocked** — as a row of tiles with counts, followed by an **Items to review**
summary strip and a table of assigned work. The table SHALL show each item with its type, title and
board, its priority, its column with the stage colour, its planned start, its due date, signal
badges and an **Open** control. Signal badges SHALL be limited to **Blocked**, **Overdue** and
**Due this week**. Choosing a tile SHALL narrow the table while keeping the My work tabs visible;
choosing a tab SHALL clear the signal filter. Rows and Open SHALL open the item on its board.

#### Scenario: The four-signal review table

- **WHEN** the current person has assigned work and opens Today
- **THEN** My work shows exactly the four signal tiles above an Items to review table
- **AND** the table names each item's priority, column, start, due and any of the three signal badges

#### Scenario: A signal narrows the table

- **WHEN** a person chooses **Overdue**
- **THEN** the table shows only assigned overdue work, with **Overdue** badges
- **AND** the Upcoming, Overdue and Completed tabs remain visible

#### Scenario: Open from the table

- **WHEN** a person chooses an item or its Open control
- **THEN** the item opens on its board

#### Scenario: No extra warnings

- **WHEN** the My work table is drawn
- **THEN** it introduces no signals beyond Open cards, Due this week, Overdue and Blocked
