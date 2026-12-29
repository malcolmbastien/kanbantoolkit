# discovery-flow Specification

## MODIFIED Requirements

### Requirement: A board offers Discovery, Delivery and End-to-end views

A Team or Program board SHALL offer a **Discovery** working view for its discovery flow and the
existing **Delivery** board view with its flow tabs in its top bar and phone view controls. Those
controls SHALL NOT list an **End-to-end** view. An explicit `view=end-to-end` link SHALL still open
the board's read-only composition of its own discovery flow, commitment gate and delivery flows.

#### Scenario: Switching views

- **WHEN** a person opens Discovery and then switches to Delivery
- **THEN** each view shows only the matching part of this board
- **AND** the URL and reload keep the selected view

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

## ADDED Requirements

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
