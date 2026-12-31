## MODIFIED Requirements

### Requirement: Program team connections carry a clickable dependency node

The Program Work map SHALL draw one clickable **Depends on** node on each red team-to-team
connection, clear of every team and initiative card, with a count when several edges join the same
team pair. Selecting it SHALL open the team dependency inspector for every edge between those teams,
with that pair highlighted like the team dependency rows.

#### Scenario: Reading a Program team dependency on the map

- **WHEN** a Program Work map has a dependency between two teams
- **THEN** a **Depends on** node sits on the red connection between them, clear of the team and initiative cards
- **AND** selecting it opens the Team dependency inspector for that team pair

#### Scenario: Repeated dependencies between two teams

- **WHEN** two edges connect the same team pair
- **THEN** the connection draws one node carrying a count of two
- **AND** selecting it opens the inspector with both edges and their combined work

#### Scenario: Keeping the dependency node clear of cards

- **WHEN** a dependency connection would otherwise put its node across a team or initiative card
- **THEN** the layout reserves space for and places the node clear of those cards
