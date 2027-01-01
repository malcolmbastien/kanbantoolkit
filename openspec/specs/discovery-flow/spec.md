# discovery-flow Specification

## Purpose

Defines a board's contained discovery flow: its fixed stages, option types, Discovery and Delivery views with an unlisted End-to-end link, the board-local commitment gate into delivery flows, and how abandoned and excluded discovery work is read.

## Requirements

### Requirement: Each Team and Program board owns one discovery flow

A Team or Program board SHALL own exactly one discovery flow with three fixed stages: **Ideas**, **Explore** and **Ready to commit**. A split SHALL refine a stage into cells without adding another top-level stage. A Portfolio board SHALL NOT have a discovery flow, and discovery work SHALL NOT be shared across boards or committed across boards.

#### Scenario: The discovery flow's stages

- **WHEN** a person opens a Team or Program board's discovery flow
- **THEN** it has the top-level stages Ideas, Explore and Ready to commit in that order

#### Scenario: Refining a discovery stage

- **WHEN** a person splits Explore into Research and Validate
- **THEN** both cells still read as Explore
- **AND** the discovery flow still has three top-level stages

#### Scenario: Portfolio boards have no discovery flow

- **WHEN** a portfolio board is opened
- **THEN** it offers no discovery flow or Discovery view

### Requirement: Discovery options use the existing card-type vocabulary

An option in a discovery flow MAY carry any existing workspace card type, or None. Discovery SHALL NOT introduce a third type vocabulary. The reserved **Initiative** type and a board's initiative categories SHALL NOT be offered on an option before it is committed to an Initiatives flow. The type SHALL NOT determine the option's destination, shape, stage or lifecycle.

#### Scenario: An untyped option

- **WHEN** a person creates an option in Ideas without choosing a type
- **THEN** it reads as type None and can move through discovery and commit normally

#### Scenario: A tentative card type in discovery

- **WHEN** an option carries the workspace type Bug while in Explore
- **THEN** the Bug label is shown from the existing card-type vocabulary
- **AND** the option is still an option, not a delivery card

#### Scenario: No initiative category before commitment

- **WHEN** a person opens an option's type fields in discovery
- **THEN** the reserved Initiative type and the board's initiative categories are not offered

### Requirement: Commitment enters one own delivery flow

Only an option in **Ready to commit** SHALL cross into a delivery flow of the same board. Every own delivery flow SHALL be an open destination with no acceptance or opt-in control. A Team board SHALL offer its Initiatives flow and its Cards flows; a Program board SHALL offer only its Initiatives flow. One option SHALL commit to one delivery flow.

#### Scenario: Committing a task-sized option to a Cards flow

- **WHEN** a person commits a Ready to commit option to one of the team board's Cards flows
- **THEN** the same item is placed in that flow's Committed stage
- **AND** it stays a card and keeps its card type or None

#### Scenario: Committing an outcome to the Initiatives flow

- **WHEN** a person commits a Ready to commit option to the team board's Initiatives flow
- **THEN** the same item becomes an Initiative in that flow's Committed section
- **AND** its old card type is named in its history

#### Scenario: Several Cards flows through an Initiative

- **WHEN** a committed Initiative is broken into child cards placed in several of the board's Cards flows
- **THEN** its section derives from the rollup across all those child cards
- **AND** the option committed once, to the Initiatives flow

#### Scenario: A Program board's single destination

- **WHEN** a person commits an option on a Program board
- **THEN** its own Initiatives flow is the only destination offered
- **AND** the commitment lands there with no destination picker

### Requirement: Commitment checks Ready to commit and target WIP

Commitment SHALL require the Ready to commit cell's exit criteria to be met and SHALL apply the target flow's WIP policy at the landing cell. If either refuses, the whole commitment SHALL be refused before any item, placement or history change.

#### Scenario: An open exit criterion

- **WHEN** an option in Ready to commit has an unticked exit criterion
- **THEN** commitment is refused and the option stays in its cell
- **AND** nothing changes on the target flow

#### Scenario: A WIP refusal at the target

- **WHEN** the target Cards flow's WIP policy refuses the landing move
- **THEN** commitment is refused and the option stays in Ready to commit

### Requirement: Commitment keeps one item and one placement on the board

Commitment SHALL change the existing placement's cell from the discovery flow to the chosen delivery flow; it SHALL NOT copy the item or create a second placement. The item SHALL keep its identity, history, people, tags and links. The crossing SHALL be recorded in history with its commitment time. A committed item SHALL NOT be moved back into a discovery flow by dragging.

#### Scenario: Committing leaves one placement

- **WHEN** an option commits to a delivery flow
- **THEN** it has one placement on the board, now in that delivery flow
- **AND** its history records the commitment crossing

#### Scenario: Dragging back is refused

- **WHEN** a person drags a committed card from a delivery flow over a discovery cell
- **THEN** the discovery cell does not accept it and the card stays in delivery

### Requirement: A board offers Discovery, Delivery and End-to-end views

A Team or Program board SHALL offer a **Discovery** working view and the existing **Delivery** board view in its top bar and phone view controls. In the wide top bar, Discovery and Delivery SHALL sit together as one segmented toggle labelled **Primary board views** before the **Views** menu; Discovery SHALL use a lightbulb glyph and Delivery a rocket. Those controls SHALL NOT list an **End-to-end** view; an explicit `view=end-to-end` link SHALL still open the read-only composition.

#### Scenario: Switching views

- **WHEN** a person opens Discovery and then switches to Delivery
- **THEN** each view shows only the matching part of this board
- **AND** the URL and reload keep the selected view

#### Scenario: Primary board view toggle

- **WHEN** a Team or Program board is read in the wide top bar
- **THEN** Discovery and Delivery sit adjacent inside one segmented group labelled Primary board views, ahead of the Views menu
- **AND** the Views menu holds Dashboard, Timeline, Planning, Flow, Work map, Archive and Search
- **AND** Discovery shows the lightbulb icon and Delivery the rocket icon
- **AND** each segment keeps its own pressed state and accessible button name
- **AND** a portfolio board, which has neither view, shows no toggle

#### Scenario: Discovery works like a board flow

- **WHEN** a person creates, moves, splits or edits an option in Discovery
- **THEN** its cells, WIP limits, exit criteria, policy and card details behave as on the board's other flows

#### Scenario: Phone access

- **WHEN** a person opens the board on a phone
- **THEN** Discovery and Delivery are reachable from the board's view controls without page overflow
- **AND** End-to-end is not offered there

#### Scenario: End-to-end is unlisted

- **WHEN** a person reads a Team or Program board's top bar or phone view controls
- **THEN** no End-to-end view button is shown
- **AND** an explicit `view=end-to-end` link still opens the read-only End-to-end view

### Requirement: The End-to-end view is a read-only composition

The End-to-end view SHALL compose the board's own discovery stages, commitment gate and own delivery flows in one reading. It SHALL NOT edit, move, create, commit or drag work, and it SHALL offer no actions that change the workspace.

#### Scenario: Reading the whole board

- **WHEN** a person opens End-to-end
- **THEN** the discovery stages, gate and every own delivery flow are visible together
- **AND** options appear before the gate and committed work appears after it

#### Scenario: No edits in End-to-end

- **WHEN** a person tries to drag, commit or edit an item there
- **THEN** the workspace is unchanged and no edit control is offered

### Requirement: Archive accepts discarded discovery work

The single-item file-away action on an option in any discovery stage SHALL be **Discard** — never **Cancel** or **Archive** — and its drawer and card menu SHALL offer no Delete. Discarding SHALL ask an optional reason, remove it from the live Discovery and End-to-end views, record it in the Archive as **Discarded** — never **Cancelled** or **Completed** — and allow restoration to its previous discovery cell. The Archive SHALL list discarded options beside filed and cancelled delivery work.

#### Scenario: Abandoning an option

- **WHEN** a person discards an option in Explore with a reason
- **THEN** it leaves the live discovery flow and is recorded as Discarded in the Archive with the reason
- **AND** the card menu and drawer offer Discard only, with no Cancel, Archive or Delete action

#### Scenario: Restoring an abandoned option

- **WHEN** a person restores that option from the Archive
- **THEN** it returns to its previous discovery cell

#### Scenario: Completed is never invented for an option

- **WHEN** an option is discarded from any discovery stage
- **THEN** it is never recorded as Completed

### Requirement: Discovery wears its own exploratory surface

The Discovery view SHALL wear a warm dot-grid scratchpad canvas, a warm parchment **Discovery Mode**
sub-nav bar with a 2px warm-stone bottom stripe and warm ink, its helper note **shape and validate
ideas before committing to Delivery**, and dashed column frames; Delivery stays flat and
solid-framed. Discovery SHALL use the standard rose **Over WIP limit** hazard and amber **At limit**
WIP readings.

#### Scenario: Entering Discovery

- **WHEN** a person opens a Team or Program board's Discovery view
- **THEN** the canvas is warm and dotted, the sub-nav bar is warm parchment with a stone stripe and helper note, and the column frames are dashed

#### Scenario: Sending an option

- **WHEN** a ready option is sent with its **Send to Delivery →** action
- **THEN** it opens the destination picker (or commits to the single destination)
- **AND** Delivery is unchanged except for the committed work

### Requirement: Discovery columns contrast with the warm canvas

In the light theme, Discovery columns SHALL use surfaces `#faf5ff` Ideas (violet/plum), `#fffbeb`
Explore (amber/gold) and `#f5f5f4` Ready to commit (warm taupe), headers `#e9d5ff`, `#fde68a` and
`#e7e5e4`, and dashed borders `#a855f7`, `#f59e0b` and `#78716c` against the warm `#f4f2ed`
canvas. Header ink and controls SHALL meet the contrast floor. Delivery SHALL keep its own
families — Committed slate, In Progress indigo and Done green.

#### Scenario: Discovery columns on warm paper

- **WHEN** a Discovery board is drawn in the light theme
- **THEN** its three columns use the violet/plum, amber/gold and warm-taupe surfaces, headers and
  dashed borders for their family
- **AND** white cards and Delivery columns keep their own six-stage family colours

#### Scenario: Dark Discovery columns

- **WHEN** a Discovery board is drawn in the dark theme
- **THEN** Ideas uses `#231636` surface, `#3f2a6b` header and `#6b21a8` border
- **AND** Explore uses `#2c1a0f` surface, `#78350f` header and `#92400e` border
- **AND** Ready to commit uses the taupe `#292524` header, `#1c1917` surface, `#57534e` border
  and `#a8a29e` accent
- **AND** Delivery keeps its slate, indigo and green families

### Requirement: Discovery offers the board's reading controls

The Discovery view SHALL offer the same sub-nav controls as Delivery with the same permissions,
responsive toolbar, handheld Board actions sheet and edit-mode rules. Filters SHALL narrow and
count discovery options; Activity SHALL read the board stream; Connections SHALL draw only
hierarchy strings over rendered discovery options.

#### Scenario: Reading discovery controls

- **WHEN** a person opens a board's Discovery view
- **THEN** the sub-nav offers detail, Connections, Activity, Filters, Edit layout and Board settings
- **AND** a filter narrows the discovery options and the closed-filter notice counts options
- **AND** Connections draws the board's hierarchy strings over discovery cards and no dependency strings

#### Scenario: Handheld discovery controls

- **WHEN** the same view is opened on a handheld screen
- **THEN** detail and Filters sit in its bar and Connections and Activity sit in its Board actions sheet

### Requirement: Discovery Activity and Filters use standard control chrome

On Discovery, **Activity** and **Filters** SHALL use the standard quiet slate border and surface chrome with slate ink and an indigo active state, matching the other sub-nav controls and Delivery, rather than the warm Discovery pill fill. The handheld Discovery Filters toggle SHALL use the same quiet treatment.

#### Scenario: Discovery reading controls match

- **WHEN** a person opens a board's Discovery view
- **THEN** Activity and Filters wear the same quiet control chrome as Connections, Detail, Edit layout and Board settings
- **AND** an active Activity or Filters button uses the indigo wash and ink

### Requirement: Discovery warnings follow explicit states and dates

A discovery option SHALL carry only warnings about its explicit state, its links and dates the user
entered: **Blocked**, **Waiting on**, overdue and due-soon due dates, **Due before target**, late
sub-tasks and **Late start** from a passed target start. Delivery-only **Nd in lane** / **Stale**
and **Unowned** badges SHALL NOT appear on discovery cards or in their warnings, and initiative
health and rollup flags SHALL NOT apply to options.

#### Scenario: A dated discovery option

- **WHEN** a discovery option has a passed due date, a late checklist entry and a passed target start
- **THEN** its card and drawer show the overdue, late sub-task and Late start warnings
- **AND** the drawer also shows Due before target when the dates disagree

#### Scenario: An old, unowned discovery option

- **WHEN** a discovery option has sat in Ideas beyond the staleness threshold with no assignee
- **THEN** its card and warnings show no Nd in lane, Stale or Unowned warning

### Requirement: Delivery readings ignore discovery work

Discovery options, moves, assignments and abandoned work SHALL NOT appear in or affect Timeline,
Planning, Flow, or Dashboard Initiatives, Needs attention, health and delivery rollups. Work map
SHALL show discovery contributors only through its single Discovery group, never in delivery
initiative nodes or counts. Dashboard Time in column SHALL show Discovery separately as its own
option counts and ages.

#### Scenario: A dated option

- **WHEN** an option in Explore has target and due dates
- **THEN** Timeline does not draw it or list it in the undated tray
- **AND** it affects no timeline counts

#### Scenario: Discovery moves before commitment

- **WHEN** an option moves through Ideas, Explore and Ready to commit
- **THEN** no Flow throughput, WIP, cycle time, lead time or flow efficiency reads those moves

#### Scenario: An assigned option

- **WHEN** a person is assigned only to a discovery option
- **THEN** Timeline, Planning, Flow and Dashboard delivery readings do not show that person or the option
- **AND** the Work map shows the person only under the Discovery group, never an initiative connection

#### Scenario: Abandoned before commitment

- **WHEN** an option is discarded in discovery
- **THEN** Planning records no delivery, Dashboard's Initiatives and Needs attention raise no signal and Flow counts no throughput

#### Scenario: Discovery shape on the team dashboard

- **WHEN** a team dashboard renders Time in column
- **THEN** Discovery options appear only in the Discovery group's counts, ages and summary
- **AND** the Initiatives table, Needs attention and health remain delivery-only

### Requirement: An option context menu commits through a nested destination menu

For a Ready to commit option, its context menu SHALL present **Commit to** as a nested menu item
opening a destination menu of this board's delivery flows, and a nested sheet page on a handheld
screen. Choosing a destination commits into that flow; a refusal leaves the option unchanged and
announces why. A Team board offers its Initiatives flow and Cards flows; a Program board offers
only its Initiatives flow.

#### Scenario: Team destinations are nested in the option menu

- **WHEN** a person opens a Ready to commit option's context menu on a Team board and chooses **Commit to**
- **THEN** a nested destination menu lists the Initiatives flow and the board's Cards flows
- **AND** choosing one commits the option into that flow

#### Scenario: Program has one nested destination

- **WHEN** a person opens **Commit to** on a Program board option
- **THEN** the nested destination menu lists only the Initiatives flow
- **AND** choosing it commits the option

#### Scenario: Refused commitment stays put

- **WHEN** a person chooses a destination while a Ready to commit exit criterion is unticked
- **THEN** the option stays in its discovery cell
- **AND** the refusal is announced without changing work

### Requirement: A new option lands at the bottom of Ideas

Creating an option in Ideas SHALL append it after every option already in that cell, including
older placements without an explicit rank. Under the board's manual order it SHALL appear at the
bottom of Ideas, and later moves, reorders or chosen sorts SHALL treat it like any other option.

#### Scenario: Adding an option to seeded Ideas

- **WHEN** a person creates a new option on a board whose Ideas column already holds unranked options
- **THEN** the new option sits below every existing option in Ideas

#### Scenario: Adding a second option

- **WHEN** a person creates another option in Ideas
- **THEN** it appends below both the seeded options and the first new option

### Requirement: Discovery options are organized by type and tags, not dependencies

Discovery options SHALL NOT have dependency links or a parent while in discovery, and SHALL NOT be
offered as a parent or dependency to other items. They MAY carry a card type, None, and tags; those
labels organize them before commitment. The card menu SHALL disable **Set parent** and **Remove
parent**, and the drawer SHALL omit **Parent** and **Dependencies** controls. API parent writes on
a discovery option SHALL be refused. A committed option keeps no discovery dependency links.

#### Scenario: Organizing options

- **WHEN** a person sets an option's type or adds a tag in discovery
- **THEN** the label is saved as usual
- **AND** no dependency or parent control is offered on the option

#### Scenario: Disabled hierarchy actions on an option

- **WHEN** a person opens a discovery option's card menu
- **THEN** Set parent and Remove parent are disabled
- **AND** no child-card action is offered

#### Scenario: Discovery options stay out of other items' pickers

- **WHEN** a person opens another item's parent selector or Add a dependency picker
- **THEN** discovery options are not offered

#### Scenario: Parent writes are refused

- **WHEN** a client tries to set or clear a parent on a discovery option
- **THEN** the write is refused and no edge changes

### Requirement: Ready to commit sends each option from beside its card

Each option in **Ready to commit** SHALL carry a **Send to Delivery** arrow action to the right of
its card, and the column footer SHALL NOT draw a hand-off button. It SHALL commit that one option,
opening the destination picker or committing at once when the board has one destination, with no
option-selection menu. Other options, edit mode, read-only and dimmed context SHALL NOT offer the
action.

#### Scenario: Several ready options

- **WHEN** two options sit in Ready to commit
- **THEN** each card has its own **Send to Delivery** action to its right
- **AND** the column has no hand-off button at its foot
- **AND** pressing one card's action sends that card without asking which option

#### Scenario: One ready card on a Program board

- **WHEN** a person presses a ready option's action on a Program board
- **THEN** it commits to the board's single Initiatives flow

#### Scenario: Not ready to send

- **WHEN** an option sits in Ideas or Explore, or the Discovery view is read-only or in edit layout
- **THEN** no per-card Send to Delivery action is drawn for it

### Requirement: Discovery bulk selection offers only discovery actions

A bulk selection whose options all sit in a discovery flow SHALL move within the discovery flow, and
SHALL NOT offer **Roll up to** or moving the selection to another board. When every selected option
is in **Ready to commit**, the bulk bar SHALL offer **Send to Delivery**; when the selection mixes
stages or includes an option outside Ready to commit, that action SHALL NOT be offered.

#### Scenario: Moving discovery options in bulk

- **WHEN** a person selects discovery options and opens the bulk bar's lane list
- **THEN** it lists only discovery cells
- **AND** Roll up to and the board move control are not offered

#### Scenario: Sending several ready options

- **WHEN** every selected option is in Ready to commit
- **THEN** the bulk bar offers Send to Delivery
- **AND** choosing a delivery flow sends every selected option together
- **AND** the selection clears

#### Scenario: A selection that cannot all cross

- **WHEN** the selection includes an option in Ideas or Explore
- **THEN** the bulk bar does not offer Send to Delivery

#### Scenario: A refusal changes nothing

- **WHEN** any selected option cannot be committed to the chosen destination
- **THEN** no option in the selection is committed

### Requirement: Switching between Discovery and Delivery sweeps the entering board in

A direct switch between a board's **Discovery** and **Delivery** views SHALL animate the entering
view with a directional slide and fade: Delivery enters from the right, Discovery from the left,
over roughly 240ms. Other view changes SHALL arrive without the slide, and reduced motion SHALL make
the swap instant. The board data, URL contract and focus rules SHALL not change.

#### Scenario: Opening Delivery from Discovery

- **WHEN** a person switches from Discovery to Delivery on the same board
- **THEN** the Delivery view slides in from the right and fades in
- **AND** the URL and board state reflect Delivery immediately

#### Scenario: Returning to Discovery

- **WHEN** a person switches from Delivery back to Discovery
- **THEN** the Discovery view slides in from the left and fades in

#### Scenario: Another view

- **WHEN** a person switches from Discovery or Delivery to another board view
- **THEN** the incoming view arrives without the Discovery/Delivery slide

#### Scenario: Reduced motion

- **WHEN** the system asks for reduced motion
- **THEN** the view swap happens instantly without the slide

### Requirement: Multi-selected discovery options can be deleted

With several discovery options selected, the bulk bar SHALL offer **Delete** beside **Discard**,
confirm as deleting options permanently, and remove the selected options without an Archive row.

#### Scenario: Deleting selected options

- **WHEN** a person selects two discovery options and chooses Delete in the bulk bar
- **THEN** the confirmation asks to delete two options
- **AND** confirming removes both options from the board and leaves nothing in the Archive
