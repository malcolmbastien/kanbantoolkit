## REMOVED Requirements

### Requirement: Today shows a personal work pulse

**Reason**: The pulse counted assigned and watched items while the My work tabs listed assigned
work only, causing counts and tabs to disagree.

**Migration**: See **Today shows an assigned-work pulse** below.

### Requirement: Today's pulse filters My work

**Reason**: The filtered mode replaced the My work tab bar instead of filtering its assigned list
with the same data.

**Migration**: See **Today's pulse filters My work and keeps its tabs** below.

## ADDED Requirements

### Requirement: Today shows an assigned-work pulse

Today SHALL show counts for open cards, work due this week, overdue work and blocked work among the
current person's assigned My work entries. Every count SHALL come from those same assigned entries,
count an item once across boards, and exclude archived and done work. Today SHALL NOT show a
Deadlines panel or a Boards needing attention panel, and SHALL NOT store any new field or status.

#### Scenario: Assigned work is counted

- **WHEN** the current person is assigned a blocked card and another card due this week
- **THEN** Today's pulse includes both cards
- **AND** a watched card that is not assigned is absent from the pulse

#### Scenario: Overdue agrees with the My work tab

- **WHEN** the current person's Overdue tab lists two cards
- **THEN** the Overdue pulse card also shows 2

#### Scenario: Work counts once across boards

- **WHEN** an assigned card is placed on more than one active board
- **THEN** Today counts it once
- **AND** a done or archived card is absent from the counts

### Requirement: Today's pulse filters My work and keeps its tabs

The four pulse cards (**Open cards**, **Due this week**, **Overdue**, **Blocked**) SHALL be buttons
with a pressed state. Choosing one SHALL filter the **My work** list to assigned work matching that
card while keeping the Upcoming, Overdue and Completed tabs visible, and show a **Clear filter**
control. Choosing the card again or **Clear filter** SHALL clear the filter; choosing a tab SHALL
clear any pulse filter and show that tab. The count on the card SHALL equal the filtered list
length.

#### Scenario: Filtering from a pulse card keeps the tabs

- **WHEN** a person chooses **Overdue** above My work
- **THEN** the card is marked pressed and My work lists the overdue assigned work
- **AND** the Upcoming, Overdue and Completed tabs remain visible

#### Scenario: Choosing a tab clears the pulse filter

- **WHEN** a pulse filter is active and the person chooses the Overdue tab
- **THEN** the pulse filter clears and the Overdue tab shows its assigned overdue work

#### Scenario: Clearing the filter

- **WHEN** the person presses **Clear filter** or chooses the active pulse card again
- **THEN** the normal My work tab list returns
