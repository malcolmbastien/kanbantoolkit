## MODIFIED Requirements

### Requirement: Program team dependencies open into their work

The Program Work map SHALL let a person select a team-dependency node or row to open one dependency
inspector for that team pair. A team inspector SHALL list each related team once per direction in
**Team dependencies**, with a count. The inspector SHALL show both teams and, for each direction
present, its program initiatives and unique waiting and blocking work. Work opens in the drawer while
the map stays team-level and people-free.

#### Scenario: Drilling into a team dependency

- **WHEN** a person selects a Team dependencies row on the Program Work map
- **THEN** the dependency inspector names the source and target teams and every program initiative involved
- **AND** it lists every waiting work item and blocking work item behind that direction once
- **AND** all edges between the teams and the endpoint teams stay highlighted

#### Scenario: Repeated dependencies between two teams

- **WHEN** two dependency edges connect the same two teams through different program initiatives
- **THEN** the team inspector shows one Depends on row for the other team with a count of two
- **AND** the reverse team inspector shows one Waited on by row with a count of two
- **AND** opening the row shows both initiatives and the combined work items

#### Scenario: Dependencies in both directions

- **WHEN** one team depends on another and the other team also depends on it
- **THEN** the inspector shows one direction section for each team's dependencies, each with its own initiatives and waiting and blocking work
- **AND** the team inspector lists the other team once under Depends on and once under Waited on by, with each direction's count

#### Scenario: Opening dependency work

- **WHEN** a person selects a waiting or blocking work item from the dependency inspector
- **THEN** that item opens in the normal drawer with its off-board notice when it lives on a team board
- **AND** closing the drawer leaves the Program Work map and dependency inspector in place
- **AND** no individual person, assignee or avatar appears in the Program Work map reading

### Requirement: Program team connections carry a clickable dependency node

The Program Work map SHALL draw one red connection and one clickable **Dependencies** node for each
unordered team pair with dependencies, clear of surrounding cards. The node SHALL carry the combined
dependency count across both directions and SHALL NOT name a direction. Selecting it SHALL open the
inspector with every edge between those teams, highlighting the connection and rows.

#### Scenario: Reading a Program team dependency on the map

- **WHEN** a Program Work map has a dependency between two teams
- **THEN** a **Dependencies** node sits on the red connection between them, clear of the team and initiative cards
- **AND** selecting it opens the Team dependency inspector for that team pair

#### Scenario: Repeated dependencies between two teams

- **WHEN** two edges connect the same team pair
- **THEN** the connection draws one node carrying a count of two
- **AND** selecting it opens the inspector with both edges and their combined work

#### Scenario: Dependencies in both directions

- **WHEN** dependency edges run from the first team to the second and from the second to the first
- **THEN** the pair draws one red connection and one **Dependencies** node with the total count
- **AND** the node does not say which way the dependencies run
- **AND** selecting it opens the inspector, which names each direction and its work

#### Scenario: Keeping the dependency node clear of cards

- **WHEN** a dependency connection would otherwise put its node across a team or initiative card
- **THEN** the layout reserves space for and places the node clear of those cards
