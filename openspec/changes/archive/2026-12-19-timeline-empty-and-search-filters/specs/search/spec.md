## ADDED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with the active filter
count and **Clear filters** when any is active, six aligned fields for type, person, priority, tag,
initiative and age, then separate **Stage** and **Signals** groups. On a phone the filters SHALL
remain folded behind the **Filters** toggle until opened.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the six fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter
- **THEN** the header names how many filters are active and offers **Clear filters**
- **AND** clearing them restores **No filters** and removes the clear control

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened
