## MODIFIED Requirements

### Requirement: The Search view offers the board's saved filters

The board Search view's filter header SHALL offer a **Saved filters** control opening the same
board-scoped and shared saved filters as the Card filters drawer, with the same apply, active
marker, delete confirmation and naming flow. The saved list SHALL NOT be drawn as a full-width
block above the filter fields. Applying one SHALL narrow the search results through the shared
Card filters; **Clear filters** SHALL deactivate it while leaving the saved entry in place.

#### Scenario: Applying a saved filter in Search

- **WHEN** a person saved a filter in the Card filters drawer and opens **Saved filters** in Search, then clicks that row
- **THEN** the matching results narrow and the saved row is marked with a check and **Active**
- **AND** the filter header names the active filter count

#### Scenario: Clearing a saved filter in Search

- **WHEN** a person clicks **Clear filters** in the Search filter header while a saved filter is active
- **THEN** the filters clear and the saved row is no longer marked **Active**
- **AND** the saved filter remains listed for later use

#### Scenario: Deleting a saved filter from Search

- **WHEN** a person deletes a saved filter from the Search **Saved filters** control
- **THEN** the same confirmation names the saved filter and says active filters stay as they are
- **AND** confirming removes it from the list without clearing the active filters
