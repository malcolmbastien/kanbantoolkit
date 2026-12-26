## ADDED Requirements

### Requirement: Objective attribution changes persist on an instance

The app SHALL send an objective mapping or unmapping to the instance as one
`item.attribute` write, so a mapped initiative is still mapped after a reload. A refused or
unreachable write SHALL restore the local attribution and say why. Attribution writes SHALL NOT
change decomposition edges.

#### Scenario: Mapping survives a reload

- **WHEN** a signed-in user maps a root initiative to an objective and reloads the workspace
- **THEN** the initiative still serves that objective

#### Scenario: A live card lease refuses the change

- **WHEN** another tab holds the initiative open and the mapping write is refused with `423`
- **THEN** the local attribution is restored
- **AND** the refusal names the holder

#### Scenario: The same tab maps from an open card

- **WHEN** the tab that holds the initiative open changes its objective from the drawer
- **THEN** the mapping write is accepted and persists across a reload

#### Scenario: Nested initiative is refused

- **WHEN** the route is asked to map a nested initiative
- **THEN** it answers `422` and changes no attribution or parent edge
