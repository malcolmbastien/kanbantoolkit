## ADDED Requirements

### Requirement: An active saved filter is marked and cleared without deleting it

A saved filter matching the active filters SHALL be highlighted with a check mark and an
**Active** label, and SHALL offer **Clear** to deactivate the filters without deleting the saved
entry. The filter summary SHALL offer **Clear filters**. Deleting a saved filter SHALL use a
delete-labelled trash control behind a confirmation and SHALL leave active filters unchanged.

#### Scenario: A saved filter is active

- **WHEN** a person applies a saved filter
- **THEN** its row is highlighted with a check and **Active** label
- **AND** the row offers **Clear** and the summary offers **Clear filters**

#### Scenario: Clearing the active saved filter

- **WHEN** the person presses **Clear** on the active saved row
- **THEN** the filters are cleared while the saved filter stays in the list
- **AND** the row is no longer marked **Active**

#### Scenario: Deleting a saved filter

- **WHEN** the person presses the trash control for a saved filter
- **THEN** a confirmation names the saved filter and says active filters stay as they are
- **AND** cancelling keeps the filter, while confirming deletes it without clearing active filters
