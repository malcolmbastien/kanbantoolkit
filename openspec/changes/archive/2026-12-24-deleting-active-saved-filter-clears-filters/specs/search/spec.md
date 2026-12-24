## MODIFIED Requirements

### Requirement: The Search view offers the board's saved filters

The Search view SHALL offer a **Saved filters** control in its own row under the header, opening
the board and shared saved filters as the Card filters drawer with the apply, active marker,
delete confirmation and naming flow. The saved list SHALL NOT sit above the fields. Applying one
narrows results through the Card filters; **Clear filters** deactivates it but keeps the entry.
Deleting the active filter SHALL clear Search filters, stage and query; deleting an inactive one
SHALL leave them.

#### Scenario: Applying a saved filter in Search

- **WHEN** a person saved a filter in the Card filters drawer and opens **Saved filters** in Search, then clicks that row
- **THEN** the matching results narrow and the saved row is marked with a check and **Active**
- **AND** the Saved filters control names the active saved filter

#### Scenario: Clearing a saved filter in Search

- **WHEN** a person clicks **Clear filters** in the Search filter header while a saved filter is active
- **THEN** the filters clear and the saved row is no longer marked **Active**
- **AND** the saved filter remains listed for later use

#### Scenario: Deleting a saved filter from Search

- **WHEN** a person deletes the saved filter matching the active Search filters and confirms
- **THEN** the confirmation names it and says the active filters will be cleared
- **AND** confirming removes it and clears the active filters, Search stage and query
- **AND** cancelling keeps the saved filter and the active filters, stage and query

#### Scenario: Deleting an inactive saved filter from Search

- **WHEN** a person deletes a saved filter that does not match the active Search filters and confirms
- **THEN** the confirmation names it and says active filters stay as they are
- **AND** confirming removes it and leaves the active filters, Search stage and query unchanged
