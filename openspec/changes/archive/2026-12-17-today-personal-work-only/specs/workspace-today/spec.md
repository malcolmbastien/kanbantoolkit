## REMOVED Requirements

### Requirement: Today shows a derived workspace pulse and deadlines

**Reason**: Deadlines and workspace-wide counts tracked cards the person was neither assigned to
nor watching. The pulse is now scoped to personal tracked work.

**Migration**: See **Today shows a personal work pulse** below; the Deadlines panel is removed.

### Requirement: Today gathers watches, recent boards and board attention

**Reason**: Boards needing attention was a second workspace dashboard and tracked cards outside the
person's work and watches.

**Migration**: See **Today gathers watched updates and recent boards** below; the Boards needing
attention panel is removed.

## ADDED Requirements

### Requirement: Today shows a personal work pulse

Today SHALL show counts for open cards, work due this week, overdue work and blocked work among the
current person's assigned or watched items. Every count SHALL be derived from the current graph,
count an item once across boards, and exclude archived and done work. Today SHALL NOT show a
Deadlines panel or a Boards needing attention panel, and SHALL NOT store any new field or status.

#### Scenario: Assigned and watched work is counted

- **WHEN** the current person is assigned a blocked card and watches another card due this week
- **THEN** Today's pulse includes both cards
- **AND** a card neither assigned to nor watched by the person is absent from the counts

#### Scenario: Work counts once across boards

- **WHEN** a tracked card is placed on more than one active board
- **THEN** Today counts it once
- **AND** a done or archived card is absent from the counts

### Requirement: Today gathers watched updates and recent boards

Today SHALL show updates on watched cards from the inbox newest first, with unread state, a way to
mark all read and rows that open the card on its board. It SHALL show recent boards opened in this
browser for quick access, including starred boards. When a section has no data, it SHALL say what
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
