## MODIFIED Requirements

### Requirement: The Search results table splits Type and Name

On a wide window the board Search view's results table SHALL give each row a separate **Type**
column for the type badge and **Name** column for the title and match excerpt, with **Blocked** in
the **Status** column, so every title starts at the same left edge whatever the type label's
width. The **Due** column SHALL show only a due date (or **—**) and never days in lane; a due chip
SHALL stay on one line. On a phone the row list keeps its title and metadata layout and carries no
lane-age text.

#### Scenario: Reading the results table

- **WHEN** a person opens the board Search view on a wide window
- **THEN** the table headers are **Type**, **Name**, **Status**, **People**, **Priority**, **Due**, **Created** and **Tags**
- **AND** type badges line up in the Type column and every title begins at the same left edge in the Name column
- **AND** a match excerpt sits beneath the title in the Name column
- **AND** a blocked row shows **Blocked** in the Status column, not in Name

#### Scenario: Reading the Due column

- **WHEN** a result has no due date, or has an overdue due date
- **THEN** its Due cell shows **—** or the due chip respectively, with no days-in-lane text
- **AND** the due chip stays on one line

#### Scenario: Rows with different type labels

- **WHEN** rows show labels of different widths such as **Bug**, **User Story** and **Initiative**
- **THEN** their titles still start at the same horizontal position
- **AND** clicking a title still opens that card
