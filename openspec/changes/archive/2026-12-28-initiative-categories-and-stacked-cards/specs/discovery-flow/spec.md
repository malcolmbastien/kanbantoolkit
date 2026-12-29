## MODIFIED Requirements

### Requirement: Discovery options use the existing card-type vocabulary

An option in a discovery flow MAY carry any existing workspace card type, or None. Discovery SHALL NOT introduce a third type vocabulary. The reserved **Initiative** type and a board's initiative categories SHALL NOT be offered on an option before it is committed to an Initiatives flow. The type SHALL NOT determine the option's destination, shape, stage or lifecycle.

#### Scenario: No initiative category before commitment

- **WHEN** a person chooses a type for an option in a discovery flow
- **THEN** the reserved Initiative type and the board's initiative categories are not offered
