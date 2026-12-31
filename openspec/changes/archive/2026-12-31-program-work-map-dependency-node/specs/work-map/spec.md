## ADDED Requirements

### Requirement: Program team connections carry a clickable dependency node

The Program Work map SHALL draw one clickable dependency node at the midpoint of each red
team-to-team connection. When several dependency edges join the same team pair, the node SHALL show
their count once. Selecting the node SHALL open the team dependency inspector for every edge
between those teams, with that pair highlighted like the team dependency rows.

#### Scenario: Reading a Program team dependency on the map

- **WHEN** a Program Work map has a dependency between two teams
- **THEN** a **Depends on** node sits on the red connection between them
- **AND** selecting it opens the Team dependency inspector for that team pair

#### Scenario: Repeated dependencies between two teams

- **WHEN** two edges connect the same team pair
- **THEN** the connection draws one node carrying a count of two
- **AND** selecting it opens the inspector with both edges and their combined work
