## MODIFIED Requirements

### Requirement: Today shows the current person's work

Today SHALL list the current person's assigned open work in its **Items to review** table, using the same My work reading as the My work drawer and ordering rows by planned start with undated work last. Resolved work SHALL NOT be listed. A signed-in person SHALL be the account's person; the demo SHALL offer a picker for whose work to show. The section SHALL offer a way to open the full My work drawer.

#### Scenario: A person has assigned work

- **WHEN** the current person is assigned an open card and a completed card
- **THEN** Today lists the open card in its Items to review table and omits the completed card

#### Scenario: Nothing is assigned

- **WHEN** the current person has no assigned work
- **THEN** Today says so without showing an empty list as data

### Requirement: The My work review table names each item's facts

Each row in the My work table SHALL show the item's type, title and board, priority, column with its
stage colour, planned start, due date, signal badges and an **Open** control. Signal badges SHALL be
limited to **Blocked**, **Overdue** and **Due this week**.

#### Scenario: Table facts

- **WHEN** the current person has assigned work and opens Today
- **THEN** each row names its priority, column, planned start, due date and any of the three signal badges

#### Scenario: Open from the table

- **WHEN** a person chooses an item or its Open control
- **THEN** the item opens in the drawer on Today, or on its board for Open

## ADDED Requirements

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
