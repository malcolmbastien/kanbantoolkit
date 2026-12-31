## MODIFIED Requirements

### Requirement: Program team dependencies open into their work

The Program Work map SHALL let a person open one dependency inspector for a team pair from its node
or row. The inspector SHALL list both teams and, per direction, the related team in **Team
dependencies**, the direction's program initiatives, **Waiting work** and **Depends on** work, with a
unique item-dependency count. Counts SHALL count each item link once, not per sharing initiative.
Work opens in the drawer; the map stays team-level and people-free.

#### Scenario: Drilling into a team dependency

- **WHEN** a person selects a Team dependencies row on the Program Work map
- **THEN** the dependency inspector names the source and target teams and every program initiative involved
- **AND** its **Waiting work** list and **Depends on** list name each item behind that direction once
- **AND** all edges between the teams and the endpoint teams stay highlighted

#### Scenario: Repeated dependencies between two teams

- **WHEN** two distinct item dependencies connect the same two teams through different program initiatives
- **THEN** the team inspector shows one Depends on row for the other team with a count of two
- **AND** the reverse team inspector shows one Waited on by row with a count of two
- **AND** opening the row shows both initiatives and the combined work items

#### Scenario: Dependencies in both directions

- **WHEN** one team depends on another and the other team also depends on it
- **THEN** the inspector shows one direction section for each team's dependencies, each with its own initiatives, **Waiting work** and **Depends on** items
- **AND** the team inspector lists the other team once under Depends on and once under Waited on by, with each direction's count

#### Scenario: Nested program initiatives sharing the same work

- **WHEN** nested program initiatives share work whose items have three distinct dependencies
- **THEN** the dependency node and inspector total count three dependencies, not four
- **AND** the team inspector direction rows count unique item links rather than initiative copies

#### Scenario: Opening dependency work

- **WHEN** a person selects an item from the dependency inspector's **Waiting work** or **Depends on** list
- **THEN** that item opens in the normal drawer with its off-board notice when it lives on a team board
- **AND** closing the drawer leaves the Program Work map and dependency inspector in place
- **AND** no individual person, assignee or avatar appears in the Program Work map reading

### Requirement: Program team connections carry a clickable dependency node

The Program Work map SHALL draw one red connection and one clickable **Dependencies** node for each
unordered team pair with dependencies, clear of surrounding cards. The node SHALL carry the unique
item-dependency count across both directions and SHALL NOT name a direction. Selecting it SHALL open
the inspector with every edge between those teams, highlighting the connection and rows.

#### Scenario: Reading a Program team dependency on the map

- **WHEN** a Program Work map has a dependency between two teams
- **THEN** a **Dependencies** node sits on the red connection between them, clear of the team and initiative cards
- **AND** selecting it opens the Team dependency inspector for that team pair

#### Scenario: Repeated dependencies between two teams

- **WHEN** two distinct item dependencies connect the same team pair
- **THEN** the connection draws one node carrying a count of two
- **AND** selecting it opens the inspector with both edges and their combined work

#### Scenario: Dependencies in both directions

- **WHEN** dependency edges run from the first team to the second and from the second to the first
- **THEN** the pair draws one red connection and one **Dependencies** node with the unique total count
- **AND** the node does not say which way the dependencies run
- **AND** selecting it opens the inspector, which names each direction and its work

#### Scenario: Nested program initiatives sharing the same work

- **WHEN** nested program initiatives repeat the same three item dependencies
- **THEN** the node shows a count of three, not the number of copied edges
- **AND** selecting it still lists both program initiatives under each direction

#### Scenario: Keeping the dependency node clear of cards
