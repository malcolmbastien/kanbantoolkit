## MODIFIED Requirements

### Requirement: External dependencies wear a red accent

The Work map SHALL render external dependency nodes and solid external dependency edges, list
sections and legend in a red/rose accent distinct from the amber **Discovery** group on team boards.
A Program Work map SHALL use the same solid rose accent for team dependency edges and rows. Dashed
styling SHALL be reserved for **Discovery** work, never for external or team dependencies.

#### Scenario: Red dependency accent distinct from Discovery

- **WHEN** a team Work map has an external blocker beside a Discovery group
- **THEN** blocker nodes, solid dependency edges and the dependency legend use the red/rose accent
- **AND** no external dependency edge, blocker node or dependency legend line is dashed
- **AND** Discovery keeps its amber dashed styling
- **AND** Program team dependency edges use the same solid rose dependency accent
