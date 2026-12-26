## ADDED Requirements

### Requirement: A selected initiative's Work map inspector shows everyone involved

The Work map's selected-initiative inspector SHALL show an **Everyone involved** reading from the same derived involvement as an initiative's Relationships tab: each person assigned directly or to work beneath the initiative once, with the work they carry beneath their name, and unassigned leaf work under **Unassigned**. A listed person who is a Work map node SHALL be selectable to switch the selection to that person.

#### Scenario: Reading an initiative's people and work

- **WHEN** a person selects an initiative on the Work map
- **THEN** its inspector shows **Everyone involved**
- **AND** each person appears once with the work they carry beneath their name
- **AND** unassigned leaf work is gathered under **Unassigned**
- **AND** choosing a listed person who is on the map selects that person's node

#### Scenario: Nobody is assigned

- **WHEN** a selected initiative has no assignees directly or beneath it
- **THEN** the inspector says nobody is assigned to the initiative or the work below it yet
