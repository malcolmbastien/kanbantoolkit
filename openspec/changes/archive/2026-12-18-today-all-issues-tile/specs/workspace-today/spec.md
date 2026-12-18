## MODIFIED Requirements

### Requirement: Today's pulse filters My work

My work SHALL lead its tiles with an **All issues** button counting every open assigned issue and pressed when no signal filter is active, then four signal cards (**Open cards**, **Due this week**, **Overdue**, **Blocked**) with a pressed state. Choosing a signal SHALL filter the **My work** table and show **Clear filter**. Choosing the signal again, **Clear filter**, or **All issues** SHALL restore the full list; a signal count SHALL equal its filtered list length.

#### Scenario: Filtering from a pulse card narrows the table

- **WHEN** a person chooses **Overdue** above My work
- **THEN** the card is marked pressed and My work lists the overdue assigned work
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: Clearing the filter restores open work

- **WHEN** the person presses **Clear filter** or chooses the active pulse card again
- **THEN** the full open-work table returns, ordered by planned start
- **AND** no filter is marked pressed

#### Scenario: All issues returns to the full list

- **WHEN** a signal filter is active and the person presses **All issues**
- **THEN** the full open-work table returns and **All issues** is marked pressed
- **AND** the signal card is no longer pressed

### Requirement: My work shows four signal tiles above a review table

Today's **My work** section SHALL present **All issues** followed by **Open cards**, **Due this week**, **Overdue** and **Blocked** as a row of count tiles, followed by an **Items to review** summary strip and a table of assigned work. It SHALL NOT draw an Upcoming, Overdue or Completed tab row. Choosing a tile SHALL narrow the table.

#### Scenario: The four-signal review table

- **WHEN** the current person has assigned work and opens Today
- **THEN** My work shows All issues followed by exactly the four signal tiles above an Items to review table
- **AND** no signals beyond those four are offered
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: A signal narrows the table

- **WHEN** a person chooses **Overdue**
- **THEN** the table shows only assigned overdue work, with **Overdue** badges
- **AND** no tab row is drawn
