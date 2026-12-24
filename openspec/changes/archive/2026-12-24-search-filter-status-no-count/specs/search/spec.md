## MODIFIED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with **No filters** or
**Filters active** and **Clear filters** when any is active, seven aligned fields for type, person,
priority, tag, initiative, age and created, then separate **Stage** and **Signals** groups. The
header and the phone **Filters** toggle SHALL NOT count active filter categories. On a phone the
filters SHALL remain folded behind the toggle until opened.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the seven fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter, including applying a saved filter
- **THEN** the header says **Filters active** and offers **Clear filters**
- **AND** clearing them restores **No filters** and removes the clear control

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle, which says **Filters active** when active
