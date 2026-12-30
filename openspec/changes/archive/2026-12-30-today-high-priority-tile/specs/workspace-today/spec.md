## MODIFIED Requirements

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

### Requirement: Today's pulse filters My work

My work SHALL lead its tiles with an **All issues** button counting every open assigned issue and
pressed when no signal filter is active, then four signal cards (**High Priority**, **Due this
week**, **Overdue**, **Blocked**) with a pressed state. Choosing a signal SHALL filter the **My
work** table and show **Clear filter**. Choosing the signal again, **Clear filter**, or **All
issues** SHALL restore the full list; a signal count SHALL equal its filtered list length.

#### Scenario: Filtering from a pulse card narrows the table

- **WHEN** a person chooses **High Priority** above My work
- **THEN** the card is marked pressed and My work lists only urgent and high priority open work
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

Today's **My work** section SHALL present **All issues** followed by **High Priority**, **Due this
week**, **Overdue** and **Blocked** as a row of count tiles, followed by an **Items to review**
summary strip and a table of assigned work. It SHALL NOT draw an Upcoming, Overdue or Completed
tab row. Choosing a tile SHALL narrow the table.

#### Scenario: The four-signal review table

- **WHEN** the current person has assigned work and opens Today
- **THEN** My work shows All issues followed by exactly the four signal tiles above an Items to review table
- **AND** no signals beyond those four are offered
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: A signal narrows the table

- **WHEN** a person chooses **Overdue**
- **THEN** the table shows only assigned overdue work, with **Overdue** badges
- **AND** no tab row is drawn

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
- **THEN** All issues, High Priority, Due this week, Overdue and Blocked are shown as five compact reading cells
- **AND** choosing a cell still narrows the Items to review table
