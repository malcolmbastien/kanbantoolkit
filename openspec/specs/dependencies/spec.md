# dependencies Specification

## Purpose

Defines dependency links, their derived state, and how the Connections reading presents them.

## Requirements

### Requirement: A dependency runs across the decomposition

A dependency SHALL link two items where neither is the other's parent or descendant. A self-link and any link that would close a loop through existing dependencies SHALL be refused.

#### Scenario: A sibling dependency

- **WHEN** two cards below different initiatives are linked
- **THEN** the link is accepted
- **AND** it is stored in the direction waits-for

#### Scenario: A parent is offered as a dependency

- **WHEN** one item tries to depend on its own parent or descendant
- **THEN** the link is refused

### Requirement: Dependency state is derived

A dependency's state SHALL be derived from the two endpoints' statuses. No dependency SHALL store its own status.

#### Scenario: The blocker finishes

- **WHEN** a dependency's blocker reaches Done
- **THEN** the link reads as satisfied
- **AND** it stops counting as an open wait

#### Scenario: The dependent finishes

- **WHEN** the dependent reaches Done
- **THEN** the link reads as closed

### Requirement: External dependencies are boundary work, not placements

An item placed on another board SHALL appear in the dependencies-from-other-boards band as a reading. It SHALL NOT create a placement, WIP, card count or rollup on the reading board.

#### Scenario: A card waits on another board

- **WHEN** a card here depends on an item on another board
- **THEN** the external item appears in the boundary band
- **AND** the card here names it as an open wait

### Requirement: The Connections lens starts off

The Connections reading SHALL be off whenever a board is loaded. Turning it on SHALL be a reading for the current visit, not a saved preference.

#### Scenario: A board is reloaded

- **WHEN** a person reloads a board whose Connections lens was on
- **THEN** the board loads with the lens off

#### Scenario: The lens is turned on

- **WHEN** a person turns Connections on
- **THEN** the board draws its hierarchy and dependency strings
- **AND** the cards-flow work is otherwise unchanged

### Requirement: Empty dependency stages draw no placeholder copy

An external dependencies stage with nothing waiting in it SHALL stay visually empty below its
header, without a placeholder sentence.

#### Scenario: An empty external dependencies stage

- **WHEN** a dependency stage holds no matching external work
- **THEN** its column body draws no text
- **AND** the column and its header count remain visible

### Requirement: Connection strings follow their cards when a flow scrolls

When a flow scrolls horizontally, its connection strings SHALL follow their endpoints to the
cards’ new positions. Repainting SHALL use cached content-space endpoint boxes with the live
scroll offsets, coalesced to one animation frame. Every rendered edge SHALL stay drawn while its
endpoints scroll, including when one is outside the flow’s visible area; the overlay SHALL clip
only at the board content edges.

#### Scenario: Scrolling a flow horizontally

- **WHEN** a person scrolls a cards flow sideways while the Connections lens is on
- **THEN** the strings ending at cards in that flow move with the cards
- **AND** their start circle and arrow stay on the cards’ edges

#### Scenario: Scrolling an endpoint out of view

- **WHEN** a connected card scrolls completely outside its flow’s visible area
- **THEN** its edge stays in the overlay at the card’s scrolled coordinates
- **AND** the edge is not dropped when the card returns

#### Scenario: A large board stays responsive

- **WHEN** a large flow is scrolled sideways with many connection endpoints
- **THEN** edge discovery and full-board DOM measurement are not repeated on every scroll frame
- **AND** updates are coalesced into one animation frame

### Requirement: The dependency workflow shows only live waits

The **Dependencies from other boards** workflow SHALL include only crossing links whose derived
dependency state is open: neither the external dependency nor the card here is Done. Resolved
links SHALL leave the workflow, its boundary cards and its dependency connectors, while remaining
in the card's **Relationships** drawer. Each entry's **Waited on by** list SHALL name only cards
that still wait on it. When no live crossing link remains, the workflow SHALL NOT be drawn.

#### Scenario: The external dependency reaches Done

- **WHEN** a dependency's external item moves to Done while the card here has not finished
- **THEN** the dependency and its boundary card leave the workflow
- **AND** no connector is drawn to it
- **AND** the card's waiting-on count drops by one
- **AND** the link remains readable in the card's Relationships drawer

#### Scenario: The card here reaches Done

- **WHEN** a card on this board reaches Done while its external dependency is still open
- **THEN** that closed link no longer appears in the workflow or names the finished card under Waited on by
- **AND** when no other open link touches that dependency, its entry leaves the workflow

#### Scenario: No live waits remain

- **WHEN** every crossing link on the board is satisfied or closed
- **THEN** the **Dependencies from other boards** workflow is not drawn

### Requirement: Add a dependency sits directly under Depends on

In the side drawer's **Relationships** tab, the **Dependencies** section SHALL place **Add a
dependency** directly beneath **Depends on** and its rows, before **Waiting on this** and its
rows. The waiters group SHALL stay read-only and the note that a link does not block the item
SHALL remain below.

#### Scenario: Opening the Dependencies section

- **WHEN** a person opens Relationships for a card or initiative
- **THEN** Add a dependency appears after Depends on and before Waiting on this
- **AND** Waiting on this still lists only work waiting for this item

### Requirement: A portfolio offers and draws no Connections reading

A portfolio board SHALL NOT offer a **Connections** toggle in its secondary bar, a Connections
item in its handheld Board actions, or a **Connections** button in its item drawer. It SHALL NOT
draw hierarchy or dependency connection strings over its strategy map, even when rendered
initiatives carry links.

#### Scenario: Opening a portfolio board

- **WHEN** a person opens a portfolio board
- **THEN** no Connections control is offered in the bar or handheld actions
- **AND** no connection strings are drawn between initiatives

#### Scenario: Opening an initiative from a portfolio

- **WHEN** a person opens a mapped initiative's drawer from a portfolio board
- **THEN** its header offers no Connections button

### Requirement: A card with no connections disables the drawer Connections button

The side drawer's **Connections** button SHALL be disabled when the item has no hierarchy or
dependency edge touching it anywhere in the workspace. Attribution and description mentions SHALL
NOT count as connections. The disabled button SHALL stay visible with a title explaining the item
has no connections, and SHALL not scope the lens.

#### Scenario: Opening a card with no connections

- **WHEN** a person opens a card with no decomposition edge and no dependency link
- **THEN** its drawer shows the Connections button disabled with a no-connections title
- **AND** the general Connections toggle remains available for the board

#### Scenario: Opening a connected card

- **WHEN** a person opens a card that has a parent, child, blocker or dependent
- **THEN** its drawer Connections button is enabled

### Requirement: Connections draw between every card the surface renders

The Connections lens SHALL draw hierarchy and dependency edges whose two endpoints are rendered
anywhere on the current board surface, including cards from linked workflows on a program board
and the dependency boundary band. Rendering another board's card on a program board SHALL NOT
place it on that board; the string is the same graph read over the cards on screen.

#### Scenario: Cross-board connections on a program board

- **WHEN** a program board renders its own initiative and a connected initiative in a linked workflow band
- **THEN** the Connections lens draws the edge between them
- **AND** the two cards connect across boards without adding a placement on the program board

#### Scenario: An endpoint is not rendered

- **WHEN** one endpoint is hidden by a folded band or flow, a filter or an archive state
- **THEN** no string is drawn for that edge in this reading

### Requirement: A card that lives on another board disables the drawer Connections button

The side drawer's **Connections** button SHALL be disabled when the open card's own board differs
from the board in front of the reader, even when the card has connections. The disabled button
SHALL stay visible with a title telling the reader to open the card on its own board to view its
connections, and SHALL not scope the lens. The board's own Connections toggle SHALL still draw
every edge whose endpoints it renders.

#### Scenario: A card from another board

- **WHEN** a person opens Team Nova's Identity platform from Team Atlas's external dependencies band
- **THEN** the drawer Connections button is disabled with a title saying to open it on Team Nova
- **AND** the button does not scope the lens

#### Scenario: A card from a program linked band

- **WHEN** a person opens a card from a linked workflow band on a program board
- **THEN** the drawer Connections button is disabled
- **AND** the program board's own Connections toggle still draws the cross-board edge

#### Scenario: A card away from a board on its own selected board

- **WHEN** a person opens a Team Atlas card from the dashboard with Team Atlas selected
- **THEN** the Connections button is enabled and opens Team Atlas with the lens scoped to the card

### Requirement: Discovery options carry no dependencies

A discovery option SHALL NOT carry a dependency in either direction. `canDepend`, the store, the
API and MCP SHALL refuse a link whose dependent or dependency is placed in a discovery flow. The
dependency picker SHALL offer only delivery items and SHALL NOT offer a discovery option. Migration
and workspace import SHALL remove stored links touching a discovery option.

#### Scenario: Waiting on a discovery option

- **WHEN** a delivery card tries to depend on an item placed in a discovery flow
- **THEN** the link is refused and nothing is written

#### Scenario: A discovery option waits on delivery

- **WHEN** a discovery option tries to depend on a delivery card or initiative
- **THEN** the link is refused and nothing is written

#### Scenario: Organized without dependencies

- **WHEN** a person opens a discovery option's Overview and Relationships
- **THEN** the Dependencies section and Add a dependency control are not offered
- **AND** its type and tags remain editable as usual

#### Scenario: Old state loses discovery links

- **WHEN** an older workspace or import carries a link touching a discovery option
- **THEN** the link is removed while every link between delivery items remains

### Requirement: A Full card lists its dependency links

A Full card with at least one open dependency link SHALL show a **Links (N)** section below its
footer, and below its exit-criteria checklist when both are drawn. It SHALL list only open links in
two ordered groups: **Depends on** (*must finish first*) for items this card waits on, then
**Waiting on this** (*waiting on this card*) for items that wait on it. When no open link touches
the card, no Links section SHALL be drawn.

#### Scenario: Both directions on a Full card

- **WHEN** a Full card has an open dependency and another item openly waits on it
- **THEN** its **Links (2)** section lists the blocker under **Depends on** (*must finish first*) and the dependent under **Waiting on this** (*waiting on this card*), each with its stage pill

#### Scenario: All dependency links are closed

- **WHEN** every dependency touching a Full card is satisfied or closed
- **THEN** no **Links** section is drawn on the card face
- **AND** those links remain readable in the Relationships drawer

### Requirement: A card-face link row names its item and stage

Each link row SHALL name the linked item with its current stage pill, using the Relationships
drawer's stage labels and palette, and SHALL show a **Blocked** badge when that linked item is
marked blocked. The row's hover reading SHALL include its blocked reason when present. Only open
links SHALL appear on the card face; satisfied and closed linked items SHALL stay in the drawer
only. Summary, Compact and Mini SHALL NOT draw the list.

#### Scenario: Satisfied and closed links

- **WHEN** a linked item has reached Done or the card itself has finished
- **THEN** the link does not appear in the card-face **Links** section
- **AND** it remains readable in the Relationships drawer

#### Scenario: Archived links

- **WHEN** a dependency points to an archived item
- **THEN** the archived item does not appear in the card-face **Links** section and remains in the drawer

#### Scenario: Blocked linked item

- **WHEN** a linked item in **Depends on** or **Waiting on this** is marked blocked
- **THEN** its link row shows the **Blocked** badge and includes the blocked reason in its hover title
- **AND** an unblocked linked item shows no Blocked badge

#### Scenario: Other detail levels

- **WHEN** the board is drawn at Summary, Compact or Mini detail
- **THEN** no card-face **Links** section is drawn

### Requirement: Dependency link rows open the linked item

Each card-face dependency link row SHALL open the linked item in the side drawer on the current
board without opening or dragging the card the row sits on. When the linked item lives on another
board, the drawer SHALL carry its normal off-board notice and **Open on board** action instead of
navigating away. Rows SHALL be disabled when the card is locked, inert or read-only.

#### Scenario: Opening a linked item

- **WHEN** a person presses a link row for an item on another board
- **THEN** the current board stays in front and the linked item's drawer opens with its off-board notice
- **AND** the card carrying the row does not open or drag

#### Scenario: Locked, filtered or read-only

- **WHEN** the card is locked, inert or read-only
- **THEN** its Full link rows remain readable but disabled

### Requirement: Boundary dependencies render as compact summary rows

The **Dependencies from other boards** workflow SHALL render each external dependency as a compact
summary row within its stage column rather than full card chrome, at every board detail level. The
row SHALL name its title, identity when present, home board, waited-on count, compact waiting-card
links, and an Open action; selecting it SHALL keep highlighting its dependents and drawing its
Connections string.

#### Scenario: Reading a compact dependency row

- **WHEN** a board shows the Dependencies from other boards workflow at Full or any other detail level
- **THEN** each external dependency appears as a compact summary row with its title, home board, waited-on count and waiting-card links
- **AND** its Open action opens the external item in the drawer
- **AND** selecting the row still highlights its dependent cards and its Connections string

#### Scenario: No full card chrome

- **WHEN** the board detail changes between Full, Summary, Compact and Mini
- **THEN** dependency rows keep the compact summary height and layout
- **AND** they never render the full card header, footer or Mini hover layer

### Requirement: Card-face dependency colours signal direction and blockage

On the card face, **Depends on** SHALL use an amber accent for its label, arrow mark and row edge;
**Waiting on this** SHALL use indigo; and a row whose linked item is blocked SHALL use a rose row
edge with its rose **Blocked** badge. Green SHALL NOT be used for the dependency group accent.

#### Scenario: Reading dependency direction and blockage

- **WHEN** a Full card shows open links in both directions and one linked item is blocked
- **THEN** the Depends on group and its normal row edges are amber
- **AND** Waiting on this is indigo
- **AND** the blocked linked item's row edge and badge are rose

### Requirement: Overview lists a card's open dependencies as rows

A card's **Waiting on** warning on **Overview** SHALL list its open dependency items as a vertical
list of selectable rows instead of inline quoted titles. Each row SHALL name the dependency item and
show its stage, plus a rose **Blocked** badge and blocker reason in its title when the linked item
is blocked. Selecting a row SHALL open that item through the drawer's normal dependency-row path.

#### Scenario: Card waits on multiple items

- **WHEN** a person opens Overview for a card waiting on two open items
- **THEN** its Waiting on warning shows both items as separate list rows
- **AND** each row shows the item's stage

#### Scenario: A dependency item is blocked

- **WHEN** one of the open dependency items is marked blocked with a reason
- **THEN** its row carries a rose Blocked badge and the reason in its title
- **AND** unblocked dependency rows show no Blocked badge

#### Scenario: Opening a listed dependency

- **WHEN** a person selects a dependency row in the warning list
- **THEN** the drawer opens that dependency item through the normal dependency path

### Requirement: Relationships marks a blocked dependency on its own row

In the side drawer's **Relationships** tab, a linked dependency item marked blocked SHALL be marked
in place on its one **Depends on** row: a pale rose row surface, a rose **Blocked** badge, and the
blocker reason in the row title when present. It SHALL NOT be repeated in a separate notice or
duplicate row. Unblocked dependency rows SHALL keep their ordinary surface and no Blocked badge, and
each row SHALL keep its remove control.

#### Scenario: A dependency item is blocked

- **WHEN** a person opens Relationships for a card with one blocked dependency item
- **THEN** the blocked item appears once as an ordinary dependency row
- **AND** that row carries a pale rose surface, a rose Blocked badge and the reason in its title
- **AND** no separate blocked-dependency notice is drawn

#### Scenario: No dependency item is blocked

- **WHEN** a card's dependency items are open or done but none is marked blocked
- **THEN** every dependency row keeps its ordinary surface and shows no Blocked badge
- **AND** the dependency links remain readable in the drawer
