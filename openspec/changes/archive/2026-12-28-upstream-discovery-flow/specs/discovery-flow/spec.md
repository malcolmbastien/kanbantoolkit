# discovery-flow Specification

## Purpose

Defines a board's contained discovery flow: its fixed stages, option types, working and end-to-end views, the board-local commitment gate into delivery flows, and how abandoned and excluded discovery work is read.

## ADDED Requirements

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

An option in a discovery flow MAY carry any existing workspace card type, or None. Discovery SHALL NOT introduce a third type vocabulary. The reserved **Initiative** type and a board's initiative kinds SHALL NOT be offered on an option before it is committed to an Initiatives flow. The type SHALL NOT determine the option's destination, shape, stage or lifecycle.

#### Scenario: An untyped option

- **WHEN** a person creates an option in Ideas without choosing a type
- **THEN** it reads as type None and can move through discovery and commit normally

#### Scenario: A tentative card type in discovery

- **WHEN** an option carries the workspace type Bug while in Explore
- **THEN** the Bug label is shown from the existing card-type vocabulary
- **AND** the option is still an option, not a delivery card

#### Scenario: No initiative kind before commitment

- **WHEN** a person opens an option's type fields in discovery
- **THEN** the reserved Initiative type and the board's initiative kinds are not offered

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

A Team or Program board SHALL offer a **Discovery** working view for its discovery flow, the existing **Delivery** board view with its flow tabs, and an **End-to-end** view of the board's own discovery flow, commitment gate and delivery flows. Discovery and End-to-end SHALL be reachable on wide and narrow screens like the board's other views.

#### Scenario: Switching views

- **WHEN** a person opens Discovery and then switches to Delivery or End-to-end
- **THEN** each view shows only the matching part of this board
- **AND** the URL and reload keep the selected view

#### Scenario: Discovery works like a board flow

- **WHEN** a person creates, moves, splits or edits an option in Discovery
- **THEN** its cells, WIP limits, exit criteria, policy and card details behave as on the board's other flows

#### Scenario: Phone access

- **WHEN** a person opens the board on a phone
- **THEN** Discovery and End-to-end are reachable from the board's view controls without page overflow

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

An option in any discovery stage SHALL be discardable with an optional reason. Discarding SHALL remove it from the live Discovery and End-to-end views, record it in the board's Archive as **Discarded** — never **Completed** — and allow it to be restored to its previous discovery cell. The Archive SHALL list discarded discovery options beside filed delivery work.

#### Scenario: Abandoning an option

- **WHEN** a person discards an option in Explore with a reason
- **THEN** it leaves the live discovery flow
- **AND** the board Archive lists it as Discarded with the reason in its history

#### Scenario: Restoring an abandoned option

- **WHEN** a person restores that option from the Archive
- **THEN** it returns to its previous discovery cell

#### Scenario: Completed is never invented for an option

- **WHEN** an option is discarded from any discovery stage
- **THEN** the Archive never labels it Completed

### Requirement: Delivery readings ignore discovery work

Discovery options, discovery moves, discovery assignments and abandoned discovery work SHALL NOT appear in, be counted by or affect any delivery-only reading: **Timeline**, **Planning**, **Flow**, **Work map** or **Dashboard**.

#### Scenario: A dated option

- **WHEN** an option in Explore has target and due dates
- **THEN** Timeline does not draw it or list it in the undated tray
- **AND** it affects no timeline counts

#### Scenario: Discovery moves before commitment

- **WHEN** an option moves through Ideas, Explore and Ready to commit
- **THEN** no Flow throughput, WIP, cycle time, lead time or flow efficiency reads those moves

#### Scenario: An assigned option

- **WHEN** a person is assigned only to a discovery option
- **THEN** Work map does not show that person or the option

#### Scenario: Abandoned before commitment

- **WHEN** an option is discarded in discovery
- **THEN** Planning records no delivery, Dashboard raises no signal and Flow counts no throughput
