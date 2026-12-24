## MODIFIED Requirements

### Requirement: An active saved filter is marked and cleared without deleting it

A saved filter matching the active filters SHALL be highlighted with a check mark and an
**Active** label. The drawer's active-filter bar SHALL offer **Clear filters**, which deactivates
the filters without deleting the saved entry. Deleting a saved filter SHALL use a delete-labelled
trash control and confirmation: deleting the active saved filter clears active filters; deleting
an inactive one leaves them unchanged.

#### Scenario: A saved filter is active

- **WHEN** a person applies a saved filter
- **THEN** its row is highlighted with a check and **Active** label
- **AND** the active-filter bar names the saved filter and offers **Clear filters**

#### Scenario: Clearing the active saved filter

- **WHEN** the person presses **Clear filters** in the active-filter bar
- **THEN** the filters are cleared while the saved filter stays in the list
- **AND** the row is no longer marked **Active** and the bar disappears

#### Scenario: Deleting a saved filter

- **WHEN** the person presses the trash control for the active saved filter and confirms
- **THEN** the confirmation names the saved filter and says the active filters will be cleared
- **AND** confirming deletes the saved filter and clears the active filters
- **AND** cancelling keeps both the saved filter and the active filters

#### Scenario: Deleting an inactive saved filter

- **WHEN** the person confirms deletion of a saved filter that does not match the active filters
- **THEN** the confirmation names the saved filter and says active filters stay as they are
- **AND** confirming deletes it and leaves the active filters unchanged
