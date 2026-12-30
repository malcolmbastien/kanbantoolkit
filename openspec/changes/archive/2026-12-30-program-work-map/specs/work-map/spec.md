## MODIFIED Requirements

### Requirement: A team board offers a read-only Work map view

A **team** board and a **program** board SHALL offer a **Work map** view between **Flow** and
**Archive** in its board navigation, at canonical `?view=workmap` with title `<Board> · Work map`.
A **portfolio** board SHALL NOT offer it, and a `?view=workmap` link there SHALL stay on its
strategy map. The view SHALL be lazy-loaded and read-only.

#### Scenario: Wide navigation and history

- **WHEN** a person opens Work map on a team or program board
- **THEN** the tab sits between Flow and Archive and reads pressed
- **AND** the URL is `?board=…&view=workmap` and reloading or going back keeps the view

#### Scenario: Boards without team work

- **WHEN** a person opens a portfolio board, or a `?view=workmap` link there
- **THEN** no Work map tab is shown and the board stays on its strategy map

#### Scenario: Phone access

- **WHEN** a person opens a phone's More sheet on a team or program board
- **THEN** Work map is offered and opens the view from there

### Requirement: The Work map abstracts cards into initiative-person connections

On a **team** board, the Work map SHALL derive one node per live non-archived initiative and one per
person assigned to it or a live card beneath it; cards and discovery options never become nodes.
Archived work is excluded, and a program board reads teams instead.

#### Scenario: Direct and rolled-up people

- **WHEN** a live initiative has direct assignees and live cards with assignees beneath it
- **THEN** both sets of people connect to that initiative
- **AND** cards never appear as nodes and there are no people unrelated to an initiative

#### Scenario: A card with no initiative parent

- **WHEN** a live delivery card has no initiative ancestor on this board, or work is archived
- **THEN** its assignees are absent from the Work map

#### Scenario: Repeated or removed people

- **WHEN** a person is assigned twice to the same work or an assigned account is missing
- **THEN** one connection is drawn and a missing account reads **Former member**
- **AND** nothing is stored or migrated by the view

#### Scenario: Discovery contributors

- **WHEN** people are assigned to one or more live discovery options on the board
- **THEN** each connects once to a single Discovery group
- **AND** no discovery option becomes a node and no option title appears on the map, list card or overview

#### Scenario: No discovery contributors

- **WHEN** no live discovery option has an assignee
- **THEN** the map has no Discovery group

## ADDED Requirements

### Requirement: A Program Work map connects teams to the program's own initiatives

A program board's Work map SHALL show its own live initiatives and the live team boards with live
delivery work beneath them. Contribution edges link teams to those initiatives; cross-team
dependency edges from live upstream chains link teams (or the initiative) per program initiative.
Linked boards' own initiatives, archived work, sub-tasks, discovery options and people SHALL NOT
become nodes.

#### Scenario: Teams deliver program initiatives

- **WHEN** a program initiative has live work beneath it on two team boards
- **THEN** the program initiative appears once with a contribution edge from each delivering team
- **AND** linked boards' own initiatives outside the program board do not become nodes
- **AND** archived work and sub-tasks contribute no team

#### Scenario: Cross-team dependency chain

- **WHEN** work under a program initiative waits on live work on another team, which waits on a
  third team
- **THEN** team dependency edges connect the teams in chain order under that program initiative
- **AND** a dependency inside one team draws no team-to-team edge
- **AND** a team with only dependency edges still appears once

#### Scenario: Empty program board

- **WHEN** the program board has no live initiative of its own
- **THEN** the map states that there are no own initiatives and linked-board work does not fill it

### Requirement: A Program Work map is a team-level reading with no people

The Program Work map SHALL be team-level: no people, assignees, avatars or person nodes in Map,
List, summary or inspectors. It SHALL offer Map and List readings with deterministic layout,
search, selection, a read-only inspector, legend, and an **Open initiative** action on a program
initiative's inspector.

#### Scenario: Reading a program initiative and a team

- **WHEN** a person selects a program initiative or a team on the Program Work map
- **THEN** the inspector names the connected teams or program initiatives and dependency directions
- **AND** no individual's name, avatar or assignment appears in the Map, List or inspector
- **AND** choosing **Open initiative** opens that program initiative's standard drawer

#### Scenario: Search, list and phone

- **WHEN** a person searches for a team or initiative, or switches to List on a phone
- **THEN** matching teams and initiatives light with their connected edges
- **AND** List groups the same program initiatives, teams and team dependencies without people
- **AND** the phone view meets the shared target, field and overflow rules
