## MODIFIED Requirements

### Requirement: Today shows the current person's work

Today SHALL list the current person's assigned open work in its **Items to review** table, using the same My work reading as the My work drawer and ordering rows by planned start with undated work last. Resolved work SHALL NOT be listed. A row SHALL open the card on its board. A signed-in person SHALL be the account's person; the demo SHALL offer a picker for whose work to show. The section SHALL offer a way to open the full My work drawer.

#### Scenario: A person has assigned work

- **WHEN** the current person is assigned an open card and a completed card
- **THEN** Today lists the open card in its Items to review table and omits the completed card
- **AND** choosing the open row opens the card on its board

#### Scenario: Nothing is assigned

- **WHEN** the current person has no assigned work
- **THEN** Today says so without showing an empty list as data

### Requirement: Today shows an assigned-work pulse

Today SHALL show counts for open cards, work due this week, overdue work and blocked work among the current person's assigned My work entries. Every count SHALL come from those same assigned entries, count an item once across boards, and exclude archived and done work. Today SHALL NOT show a Deadlines panel or a Boards needing attention panel, and SHALL NOT store any new field or status.

#### Scenario: Assigned work is counted

- **WHEN** the current person is assigned a blocked card and another card due this week
- **THEN** Today's pulse includes both cards
- **AND** a watched card that is not assigned is absent from the pulse

#### Scenario: Overdue agrees with the My work tab

- **WHEN** the current person's My work table lists two overdue cards
- **THEN** the Overdue pulse card also shows 2

#### Scenario: Work counts once across boards

- **WHEN** an assigned card is placed on more than one active board
- **THEN** Today counts it once
- **AND** a done or archived card is absent from the counts

### Requirement: My work shows four signal tiles above a review table

Today's **My work** section SHALL present **Open cards**, **Due this week**, **Overdue** and **Blocked** as a row of count tiles, followed by an **Items to review** summary strip and a table of assigned work. It SHALL NOT draw an Upcoming, Overdue or Completed tab row. Choosing a tile SHALL narrow the table.

#### Scenario: The four-signal review table

- **WHEN** the current person has assigned work and opens Today
- **THEN** My work shows exactly the four signal tiles above an Items to review table
- **AND** no signals beyond those four are offered
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: A signal narrows the table

- **WHEN** a person chooses **Overdue**
- **THEN** the table shows only assigned overdue work, with **Overdue** badges
- **AND** no tab row is drawn

## REMOVED Requirements

### Requirement: My work Upcoming shows planned start dates

**Reason**: The Upcoming tab and its sibling group tabs are removed; the review table now shows all open assigned work ordered by planned start.

**Migration**: See **My work review table shows planned start dates** below.

### Requirement: Today's pulse filters My work and keeps its tabs

**Reason**: The Upcoming, Overdue and Completed tab row is removed, so a pulse filter narrows the one open-work table instead of coexisting with group tabs.

**Migration**: See **Today's pulse filters My work** below.

## ADDED Requirements

### Requirement: My work review table shows planned start dates

The **My work** review table SHALL show each row's planned start date (`targetStartDate`), or say **No start date**, and SHALL order its open-work rows by planned start date with undated work after dated work.

#### Scenario: Review rows show starts

- **WHEN** the current person has open assigned work in Today's My work table
- **THEN** each row names when the work is planned to start
- **AND** rows with earlier start dates come before later or undated work

### Requirement: Today's pulse filters My work

The four pulse cards (**Open cards**, **Due this week**, **Overdue**, **Blocked**) SHALL be buttons with a pressed state. Choosing one SHALL filter the **My work** table to assigned open work matching that card and show a **Clear filter** control. Choosing an active card again or **Clear filter** SHALL restore the full open-work list; the count on the card SHALL equal the filtered list length.

#### Scenario: Filtering from a pulse card narrows the table

- **WHEN** a person chooses **Overdue** above My work
- **THEN** the card is marked pressed and My work lists the overdue assigned work
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: Clearing the filter restores open work

- **WHEN** the person presses **Clear filter** or chooses the active pulse card again
- **THEN** the full open-work table returns, ordered by planned start
- **AND** no filter is marked pressed
