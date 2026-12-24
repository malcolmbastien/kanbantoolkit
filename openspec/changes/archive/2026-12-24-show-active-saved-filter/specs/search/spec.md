## MODIFIED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with **No filters**,
**Filters active**, or **Saved filter: <name>** when a saved filter matches, and **Clear filters**
when any is active; seven aligned fields for type, person, priority, tag, initiative, age and
created; then separate **Stage** and **Signals** groups. The header and phone **Filters** toggle
SHALL name the active saved filter without opening the Saved filters menu and SHALL NOT count
categories. On a phone the filters SHALL remain folded behind the toggle until opened.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the seven fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter without matching a saved set
- **THEN** the header says **Filters active** and offers **Clear filters**
- **AND** clearing them restores **No filters** and removes the clear control

#### Scenario: Applying a saved filter

- **WHEN** a person applies a saved filter in Search
- **THEN** the header and the phone Filters toggle say **Saved filter: <name>** while the Saved filters menu is closed
- **AND** opening the menu still shows that row marked **Active**

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened
