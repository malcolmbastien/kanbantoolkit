## MODIFIED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with the **Filters**
heading and **No filters** or **Filters active** grouped beside **Clear filters** when active;
below it, a **Saved filters** row with its control; seven aligned fields for type, person,
priority, tag, initiative, age and created; then **Stage** and **Signals** groups. The header and
phone **Filters** toggle SHALL NOT count categories. On a phone the filters SHALL fold behind the
toggle.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the seven fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**
- **AND** **Saved filters** sits in its own row below the header, above the fields

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter without matching a saved set
- **THEN** **Filters active** sits beside **Clear filters**
- **AND** clearing restores **No filters** and removes the clear control

#### Scenario: Applying a saved filter

- **WHEN** a person applies a saved filter in Search
- **THEN** the Saved filters control names it and the header draws no separate saved-filter status
- **AND** the phone Filters toggle names it while the filter block is closed

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened

### Requirement: The Search view offers the board's saved filters

The board Search view's filter block SHALL offer a **Saved filters** control in its own row below
the header, opening the same board-scoped and shared saved filters as the Card filters drawer with
the same apply, active marker, delete confirmation and naming flow. The saved list SHALL NOT be a
full-width block above the fields. Applying one SHALL narrow results through the shared Card
filters; **Clear filters** SHALL deactivate it while leaving the saved entry.

#### Scenario: Applying a saved filter in Search

- **WHEN** a person saved a filter in the Card filters drawer and opens **Saved filters** in Search, then clicks that row
- **THEN** the matching results narrow and the saved row is marked with a check and **Active**
- **AND** the Saved filters control names the active saved filter

#### Scenario: Clearing a saved filter in Search

- **WHEN** a person clicks **Clear filters** in the Search filter header while a saved filter is active
- **THEN** the filters clear and the saved row is no longer marked **Active**
- **AND** the saved filter remains listed for later use

#### Scenario: Deleting a saved filter from Search

- **WHEN** a person deletes a saved filter from the Search **Saved filters** control
- **THEN** the same confirmation names the saved filter and says active filters stay as they are
- **AND** confirming removes it from the list without clearing the active filters
