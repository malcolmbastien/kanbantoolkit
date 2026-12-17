## ADDED Requirements

### Requirement: Policy comes before Exit criteria in a cell's settings

A cell's settings popover SHALL place **Policy** before **Exit criteria**. Its Kind helper SHALL NOT
mention the default Queue stages, and its Policy field SHALL NOT carry an info-icon hint. The fields,
values, actions and save/cancel behavior SHALL remain unchanged.

#### Scenario: Reading a cell's settings

- **WHEN** a person opens a cell's settings in Edit layout
- **THEN** Policy appears above Exit criteria
- **AND** neither the default-queue helper nor the info-icon hint is shown
