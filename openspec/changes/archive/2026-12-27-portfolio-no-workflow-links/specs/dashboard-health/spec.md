## MODIFIED Requirements

### Requirement: The dashboard reads the same initiatives as the board

The dashboard SHALL list the board's initiatives from the same population and rollup the initiatives flow uses. A portfolio SHALL read only the initiatives mapped to its objectives.

#### Scenario: A team board dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** every initiative on that board appears once
- **AND** its progress comes from the work below it

#### Scenario: A portfolio dashboard

- **WHEN** a person opens a portfolio dashboard
- **THEN** it reads the initiatives mapped to its objectives
- **AND** it does not read unmapped initiatives or invent a second population of cards
