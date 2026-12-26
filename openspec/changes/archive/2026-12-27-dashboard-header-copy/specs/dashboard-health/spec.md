## ADDED Requirements

### Requirement: A team dashboard has no explanatory filler under its section headers

A team board's dashboard SHALL show the Time in column, Needs attention and Initiatives headings
without an explanatory paragraph under them. Coordination dashboard headings keep their explanatory
copy.

#### Scenario: A team dashboard opens

- **WHEN** a person opens a team board's dashboard
- **THEN** Time in column, Needs attention and Initiatives are visible headings
- **AND** no Cards per column, Every initiative this board reads or Unfinished work sentence sits under them
