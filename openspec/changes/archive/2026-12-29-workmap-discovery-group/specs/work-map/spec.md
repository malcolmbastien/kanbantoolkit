## RENAMED Requirements

- FROM: `### Requirement: Work map reads delivery work only`
- TO: `### Requirement: Work map groups Discovery contributions separately`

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
- **AND** no discovery option becomes a node and no option title is listed

#### Scenario: No discovery contributors

- **WHEN** no live discovery option has an assignee
- **THEN** the map has no Discovery group

### Requirement: The Work map offers equivalent map and list readings

The Work map SHALL offer **Map** and **List** views over the same initiatives, Discovery group,
people and connections, with search, a read-only inspector and a legend. Selecting a node SHALL
highlight it and its connected nodes and edges; selecting empty space or pressing Escape SHALL
clear the selection. Search SHALL light matching nodes and their links. No control SHALL edit the
workspace.

#### Scenario: Selecting a person and an initiative

- **WHEN** a person selects an initiative or a person on the map
- **THEN** its connected nodes and edges stay lit while unrelated ones recede
- **AND** the inspector lists that initiative's people or that person's connections
- **AND** clicking empty map space or pressing Escape clears the selection

#### Scenario: Search and the list

- **WHEN** a person searches for a name or initiative
- **THEN** matching nodes and their connections light and the rest recede
- **AND** List shows the same data grouped by initiative and keeps search and inspection
- **AND** the inspector has no Works with or team roster section

#### Scenario: Discovery group in both readings

- **WHEN** the board has discovery contributors
- **THEN** both Map and List show one Discovery group spanning the same people
- **AND** List shows it as one full-width group card above the initiative cards

#### Scenario: Empty board

- **WHEN** a team board has no live initiative and no Discovery group
- **THEN** the view says there are no live initiatives or Discovery work yet

### Requirement: A selected person's Work map inspector shows their work across initiatives

A selected person's inspector SHALL group each connected initiative with the live delivery work
beneath it assigned to that person, in decomposition order and stage; direct assignment shows
**Direct**. A Discovery connection SHALL be one Discovery row with its live option count, never
option rows. Archived and other-board work SHALL NOT be listed. Choosing a row selects its node; no
Works with or roster section appears.

#### Scenario: Reading a person's work across initiatives

- **WHEN** a person selects Maya on the Work map
- **THEN** the inspector groups **Signup redesign** with a **Direct** badge in its header and the live cards **Rebuild the signup form** and **Signup validation on retry** beneath it
- **AND** it groups **Billing migration** with **Payment retries on soft decline** and no **Direct** badge
- **AND** choosing an initiative row selects that initiative on the map as before

#### Scenario: A person who also contributes to Discovery

- **WHEN** a selected person is assigned to one or more live discovery options
- **THEN** the inspector shows one Discovery row with the live option count
- **AND** selecting it selects the Discovery group
- **AND** no option title is listed

#### Scenario: Direct-only and archived work

- **WHEN** a person is directly assigned to an initiative whose only assigned card below is archived
- **THEN** the initiative header shows a **Direct** badge with no work rows and no archived card row

#### Scenario: No connected initiative

- **WHEN** a selected person has no live initiative or Discovery connection
- **THEN** the inspector says no live initiative or Discovery work is connected to this person

### Requirement: Work map groups Discovery contributions separately

The Work map SHALL keep delivery initiative nodes and connections to live delivery work only.
Discovery options SHALL NOT appear as nodes, titles, initiative connections or delivery rows. When
at least one person is assigned to a live discovery option on the board, one Discovery group SHALL
appear in Map, List and overview, connected once to each such person. Archived options SHALL be
excluded.

#### Scenario: A person assigned only to discovery

- **WHEN** a person is assigned to a live option in Explore and to no delivery work on the board
- **THEN** Work map shows that person connected only to the Discovery group
- **AND** no option title or option node appears

#### Scenario: A discovery option below an initiative

- **WHEN** an item placed in a discovery flow sits in decomposition below an initiative
- **THEN** the Work map omits it from the initiative and its delivery people
- **AND** its assignee appears only under the Discovery group

#### Scenario: Discarded discovery option

- **WHEN** an assigned option is discarded or archived
- **THEN** it leaves the Discovery group
- **AND** a person with no other live discovery option leaves the group too

## ADDED Requirements

### Requirement: A selected Discovery group shows its people

The Work map's selected-group inspector SHALL name **Discovery**, count its people and live options,
and list each connected person as a selectable node. It SHALL NOT offer **Open initiative** or list
option titles.

#### Scenario: Selecting the Discovery group

- **WHEN** a person selects the Discovery group on the map, list or overview
- **THEN** its inspector shows Discovery with its people and live option count
- **AND** choosing a listed person switches the selection to that person
- **AND** no Open initiative action or option title appears
