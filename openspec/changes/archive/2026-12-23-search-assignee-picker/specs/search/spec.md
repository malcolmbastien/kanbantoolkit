## MODIFIED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with the active filter
count and **Clear filters** when any is active, seven aligned fields for type, person, priority,
tag, initiative, age and created, then separate **Stage** and **Signals** groups. On a phone the
filters SHALL remain folded behind the **Filters** toggle until opened.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the seven fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter
- **THEN** the header names how many filters are active and offers **Clear filters**
- **AND** clearing them restores **No filters** and removes the clear control

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened

## ADDED Requirements

### Requirement: The Search view's person filter searches the workspace

The Person field in the board Search view SHALL be a searchable picker of workspace people with
removable selected chips and **Unassigned**, not a permanent list. It SHALL cap its visible matches
and ask for typing to narrow the rest. Chosen people and **Unassigned** SHALL compose as in the
Card filters drawer.

#### Scenario: A workspace person with no matching work

- **WHEN** a workspace person is searched in the Search view's Person field
- **THEN** they are offered and choosing them adds a removable chip and narrows the results

#### Scenario: A large directory

- **WHEN** more workspace people match than the picker shows at once
- **THEN** the list caps its first page and says to type to narrow the rest

#### Scenario: Combining people and Unassigned

- **WHEN** a person chooses a teammate and also ticks **Unassigned**
- **THEN** the results include cards assigned to that teammate and unowned cards
- **AND** removing the chip leaves **Unassigned** active, and **Clear filters** clears both
