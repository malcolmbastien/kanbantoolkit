# Work Map Specification

## Purpose

The Work map is a read-only view for team and program boards. A team board's map connects its live
initiatives, its aggregated Discovery group, the people working on them and live cross-team
dependency blockers, abstracting cards and discovery options into assignment connections. A
program board's map connects its own initiatives to the teams delivering them and team-to-team
dependencies, without people.

## Requirements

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

### Requirement: The Work map fits, pans and zooms read-only on every screen

The Map SHALL fit a deterministic bounded layout to its surface and offer pointer pan, pinch and
wheel zoom, zoom in/out and Fit map controls, honouring reduced motion. On a phone the view SHALL
default to List, remain reachable from More, and have no page overflow, with finger-sized targets
and fields.

#### Scenario: Phone default and touch map

- **WHEN** a person opens Work map on a phone
- **THEN** List is shown first and Map switches to the pan-and-zoom graph
- **AND** controls, nodes and the search field meet the touch and type floors with no page overflow

#### Scenario: Read-only interaction

- **WHEN** a person drags, zooms, selects or searches on the Work map
- **THEN** the workspace is unchanged and no card menu or edit action is offered

### Requirement: The Work map clusters connected work and people deterministically

The Work map's Map reading SHALL place nodes with a deterministic force layout: connected people
and initiatives attract into clusters, unrelated nodes separate, and no two node cards overlap.
The same graph SHALL yield the same bounded coordinates, and the layout SHALL work for disconnected
components.

#### Scenario: Shared work forms a cluster

- **WHEN** two initiatives share a person or people
- **THEN** those people and initiatives sit together while unrelated work sits apart
- **AND** no node card overlaps another

#### Scenario: Repeated renders and disconnected work

- **WHEN** the Work map is drawn again for the same graph, including separate components
- **THEN** every node receives the same finite, in-bounds coordinates

### Requirement: The Work map reduces crossings and routes edges around cards

The Work map Map layout SHALL refine node positions deterministically to prevent card overlaps and
reduce edge crossings and edges passing behind unrelated cards. Each edge SHALL choose a curve
that avoids unrelated cards where one exists. The same graph SHALL still produce the same bounded
layout.

#### Scenario: A readable clustered layout

- **WHEN** a Work Map graph is laid out
- **THEN** no two node cards overlap
- **AND** edges are refined and routed to avoid crossing one another and passing behind unrelated
  cards where the graph allows
- **AND** the layout and edge paths repeat identically for the same graph

### Requirement: A selected initiative opens its full drawer

The Work map's selected-initiative inspector SHALL offer an **Open initiative** action. Choosing it
SHALL open that initiative's standard item drawer for the same board while leaving the Work map's
current reading and selected node in place. The Work map itself SHALL remain read-only; the opened
drawer follows the workspace's normal item-drawer permissions and editing rules, and closing the
drawer SHALL return to the Work map.

#### Scenario: Opening and closing the selected initiative

- **WHEN** a person selects an initiative on the Work map and chooses **Open initiative**
- **THEN** the full item drawer opens for that initiative on its board
- **AND** the Work map keeps its reading and selection with the drawer open
- **AND** closing the drawer returns to the Work map without changing workspace data

### Requirement: Secondary-button dragging pans the Work map

On the Work map, dragging with the secondary mouse button SHALL pan the canvas wherever the press
begins, including over initiative and person nodes, without selecting a node or opening a drawer.
The browser context menu SHALL NOT interrupt the gesture, and a press without movement SHALL not
change the workspace.

#### Scenario: Right-drag over a node

- **WHEN** a person right-button drags starting on a map node
- **THEN** the map pans, no node is selected and no drawer or menu opens
- **AND** the workspace is unchanged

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

### Requirement: A selected initiative's Work map inspector shows everyone involved

The Work map's selected-initiative inspector SHALL show an **Everyone involved** reading from the same derived involvement as an initiative's Relationships tab: each person assigned directly or to work beneath the initiative once, with the work they carry beneath their name, and unassigned leaf work under **Unassigned**. A listed person who is a Work map node SHALL be selectable to switch the selection to that person.

#### Scenario: Reading an initiative's people and work

- **WHEN** a person selects an initiative on the Work map
- **THEN** its inspector shows **Everyone involved**
- **AND** each person appears once with the work they carry beneath their name
- **AND** unassigned leaf work is gathered under **Unassigned**
- **AND** choosing a listed person who is on the map selects that person's node

#### Scenario: Nobody is assigned

- **WHEN** a selected initiative has no assignees directly or beneath it
- **THEN** the inspector says nobody is assigned to the initiative or the work below it yet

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

### Requirement: Team Work maps follow live cross-team dependency chains

On a team board, the Work map SHALL follow open upstream dependencies from its live initiatives
and their live delivery cards across boards, with cycle protection. Each external target becomes
one read-only **external blocker** node with title, stage, board/team name and kind, and its
assignees or **Unassigned**. Same-board, completed, archived or closed targets SHALL NOT appear.

#### Scenario: A cross-team chain with an unassigned blocker

- **WHEN** local work waits on external work, which waits on another unassigned external item
- **THEN** both external items become blocker nodes connected in order from the local initiative
- **AND** the assigned blocker names its people and team and the unassigned blocker says **Unassigned**
- **AND** a local card with no local initiative ancestor contributes no people or dependency chain

#### Scenario: Finished and local targets

- **WHEN** a link points at completed or archived work, or at work placed on the current board
- **THEN** no external blocker node or dependency edge is drawn for it

#### Scenario: A blocker with no board

- **WHEN** a followed blocker has no placement on any board
- **THEN** it appears as one blocker node tagged **No board**
- **AND** repeated graph builds yield the same nodes and edges

### Requirement: External blocker nodes are readable in Map, List, search and inspector

The Work map SHALL show external blockers and dependency edges in Map, List, search, the summary
and legend, and a read-only blocker inspector with team, stage, owners (or unassigned notice),
**Waits on** and **Required by** naming local waiter cards via their initiative.

#### Scenario: Blocker search and list parity

- **WHEN** a person searches for an external person, team or **Unassigned**
- **THEN** matching blocker nodes light with the waiting local work and related blockers
- **AND** List shows the same blockers beneath each initiative with team tag and assignment

#### Scenario: Reading the blocker chain

- **WHEN** a person selects an external blocker
- **THEN** the inspector shows its team, stage and owners or unassigned notice
- **AND** it lists the upstream blockers it waits on and the local or external work that requires it

#### Scenario: Map remains read-only

- **WHEN** a person selects, searches or lists external blockers
- **THEN** the workspace is unchanged and no card menu or edit action is offered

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

### Requirement: External dependencies wear a red accent

The Work map SHALL render external dependency nodes and solid external dependency edges, list
sections and legend in a red/rose accent distinct from the amber **Discovery** group on team boards.
A Program Work map SHALL use the same solid rose accent for team dependency edges and rows. Dashed
styling SHALL be reserved for **Discovery** work, never for external or team dependencies.

#### Scenario: Red dependency accent distinct from Discovery

- **WHEN** a team Work map has an external blocker beside a Discovery group
- **THEN** blocker nodes, solid dependency edges and the dependency legend use the red/rose accent
- **AND** no external dependency edge, blocker node or dependency legend line is dashed
- **AND** Discovery keeps its amber dashed styling
- **AND** Program team dependency edges use the same solid rose dependency accent

### Requirement: External blocker details and open actions

Selecting an external blocker SHALL show its team, stage, owners or **Unassigned**, description,
priority, target and due dates, blocked reason and external link when present. The inspector SHALL
offer an **Open dependency** action, and its **Waits on** and **Required by** rows SHALL offer open
actions to open related items in the normal drawer while keeping the Work map reading.

#### Scenario: Reading and opening an external blocker

- **WHEN** a person selects an external dependency card with a description, priority, dates, blocked reason and external link
- **THEN** the inspector shows those details and the external link
- **AND** **Open dependency** opens the dependency in the normal drawer while keeping the Work map reading

#### Scenario: Opening related dependency links

- **WHEN** a person uses an open action on a **Waits on** or **Required by** row
- **THEN** that related external blocker or local initiative opens in the normal drawer
- **AND** the Work map itself remains read-only and the selection stays in place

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

### Requirement: Work map open actions switch, toggle and dismiss the card drawer

From a team or Program Work map inspector, pressing an open action for another item SHALL switch the
open card drawer to that item without first closing it. Pressing the same open action while that item
is already open SHALL dismiss the card drawer. Pressing anywhere else in the Work map inspector
SHALL dismiss the card drawer while leaving the Work map and its selection in place.

#### Scenario: Switching work items

- **WHEN** a person opens one work item from a Work map inspector and then presses an open action for another
- **THEN** the card drawer stays open on the second item

#### Scenario: Pressing the same work item again

- **WHEN** a person presses the open action for the work item already shown in the card drawer
- **THEN** the card drawer dismisses

#### Scenario: Pressing elsewhere in the inspector

- **WHEN** a card drawer is open beside a Work map inspector and the person presses empty or non-action space in that inspector
- **THEN** the card drawer dismisses
- **AND** the Work map and inspector remain in place

### Requirement: Work map panel and selection changes complete on click

The Work map SHALL clear or change map selection and dismiss the card drawer in the same completed
click. Pointer-down alone SHALL change neither panel.

#### Scenario: Pressing and releasing the empty canvas

- **WHEN** a person presses the Work map canvas while a card drawer and a team-dependency selection are open
- **THEN** both panels remain in place while the pointer is down
- **AND** releasing the click clears the map selection and dismisses the card drawer together

#### Scenario: Clicking another Work map control

- **WHEN** a person clicks a Work map control or inspector control that is not a work-item open action while a card drawer is open
- **THEN** the card drawer dismisses on that click
- **AND** pointer-down alone changes nothing

### Requirement: Work map open actions act on click

Pressing a Work map work-item open action on pointer-down SHALL change nothing; completing its
click SHALL switch the card drawer to another work item or dismiss it when the same item is open.

#### Scenario: Work-item open actions switch or toggle

- **WHEN** a person clicks an open action for another work item, or for the same work item
- **THEN** the card drawer switches to the other item or dismisses, respectively

### Requirement: Work map legend names external dependencies

The team Work map SHALL label its rose/red cross-team dependency legend entry **External
dependency**, and its summary count SHALL read **external dependency** or **external
dependencies**. It SHALL NOT call these items external blockers.

#### Scenario: Reading the team Work map legend

- **WHEN** a team Work map has one or more cross-team dependencies
- **THEN** the legend names the rose/red entry External dependency
- **AND** the summary count names external dependencies
- **AND** the word blocker is not used for that legend entry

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

### Requirement: Team dependency inspector header has no summary pills

The Program team-dependency inspector SHALL open with its **Team dependency** label and pair heading
only, without a **Both ways** pill or a dependency-count pill at the top.

#### Scenario: Opening a team dependency inspector

- **WHEN** a person opens the Program team-dependency inspector
- **THEN** the header shows the pair heading and no **Both ways** or dependency-count pill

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
