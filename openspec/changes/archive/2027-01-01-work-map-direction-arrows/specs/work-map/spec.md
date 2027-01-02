## ADDED Requirements

### Requirement: Dependency connections on the Work map carry arrowheads

The Work map Map reading SHALL render a small decorative chevron arrowhead at the target end of
each dependency connection. Team external dependency edges SHALL point at the blocker waited on, and
program team dependency edges SHALL point at the team depended on. Program contribution edges and
person membership lines SHALL remain plain. Arrowheads SHALL follow their line's active and dim
state.

#### Scenario: Team external dependency direction

- **WHEN** a team Work map shows local work waiting on an external dependency
- **THEN** a solid rose external dependency edge runs from the waiting item to the blocker
- **AND** an arrowhead at the blocker end points at that blocker
- **AND** person-to-initiative and person-to-Discovery lines carry no arrowhead

#### Scenario: Program contribution and dependency direction

- **WHEN** a Program Work map shows a team contributing to an initiative and depending on another team
- **THEN** the contribution edge carries no arrowhead
- **AND** the dependency edge's arrowhead points at the team depended on

#### Scenario: Active and dim arrowheads

- **WHEN** a node is selected or a search narrows the map
- **THEN** each arrowhead matches the active or dim treatment of its connection line

### Requirement: Program dependencies in both directions keep a double-ended connection

A Program Work map team pair whose dependencies run in both directions SHALL keep its one drawn
connection and one dependency node and SHALL carry arrowheads at both ends of that connection. The
inspector SHALL continue to name each direction's work.

#### Scenario: Dependencies in both directions

- **WHEN** two teams depend on each other through the same program team pair
- **THEN** the pair still draws one connection and one dependency node
- **AND** the connection carries an arrowhead at both ends
- **AND** the inspector continues to name each direction's work

### Requirement: Work map legend marks dependency connections

The Work map legend SHALL include an arrow cue on the **Depends on** entry. The **Contributes**
entry SHALL have no arrow cue. The cue SHALL be decorative, and direction SHALL remain stated by
inspectors, lists and accessible text.

#### Scenario: Reading the dependency legend entries

- **WHEN** a person reads the Work map legend on a team or program board
- **THEN** the **Depends on** entry includes an arrow cue
- **AND** on a program board the **Contributes** entry has no arrow cue
