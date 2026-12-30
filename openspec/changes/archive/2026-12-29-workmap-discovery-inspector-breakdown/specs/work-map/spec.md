## MODIFIED Requirements

### Requirement: The Work map abstracts cards into initiative-person connections

The Work map SHALL derive one node per live non-archived initiative on the board and one per person
assigned to an initiative or a live delivery card beneath it. Delivery cards SHALL NOT become
nodes; a card with no initiative ancestor contributes no people. Live discovery options SHALL NOT
become nodes: their assignees connect to one Discovery group. Archived work SHALL be excluded.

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

### Requirement: Work map groups Discovery contributions separately

The Work map SHALL keep delivery initiative nodes and connections to live delivery work only.
Discovery options SHALL NOT appear as nodes, map or list labels, initiative connections or
delivery rows. When at least one person is assigned to a live discovery option on the board, one
Discovery group SHALL appear in Map, List and overview, connected once to each such person.
Archived options SHALL be excluded.

#### Scenario: A person assigned only to discovery

- **WHEN** a person is assigned to a live option in Explore and to no delivery work on the board
- **THEN** Work map shows that person connected only to the Discovery group
- **AND** no option node or option title appears on the map or list card

#### Scenario: A discovery option below an initiative

- **WHEN** an item placed in a discovery flow sits in decomposition below an initiative
- **THEN** the Work map omits it from the initiative and its delivery people
- **AND** its assignee appears only under the Discovery group

#### Scenario: Discarded discovery option

- **WHEN** an assigned option is discarded or archived
- **THEN** it leaves the Discovery group
- **AND** a person with no other live discovery option leaves the group too

### Requirement: A selected Discovery group shows its people

The Work map's selected-group inspector SHALL name **Discovery**, count its people and live
options, and list each connected person as a selectable node with the live discovery options
assigned to that person beneath their name, in placement order, each showing its title and stage.
Live options with no assignee SHALL be gathered under **Unassigned**. It SHALL NOT offer **Open
initiative** or list archived, other-board or delivery work.

#### Scenario: Selecting the Discovery group

- **WHEN** a person selects the Discovery group on the map, list or overview
- **THEN** its inspector shows Discovery with its people and live option count
- **AND** each person lists the live options assigned to them with title and stage
- **AND** live options with no assignee sit under Unassigned
- **AND** choosing a listed person switches the selection to that person
- **AND** no Open initiative action appears

#### Scenario: A person shaping several options

- **WHEN** one person is assigned to two live discovery options
- **THEN** both option titles appear beneath that person in placement order
- **AND** a shared option also appears beneath each other person assigned to it
