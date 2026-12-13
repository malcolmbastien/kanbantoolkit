# board-model Specification

## Purpose

Defines the fixed shape every board's work is read through: typed stages, flows, placements and rollups.

## Requirements

### Requirement: Every flow has four fixed stages

A board SHALL have exactly one top-level column for each of Backlog, Not Started, In Progress and Done in every flow. A split SHALL refine a stage into cells without adding another stage.

#### Scenario: A stage is split

- **WHEN** a team splits In Progress into Dev and Test
- **THEN** both cells still read as In Progress
- **AND** the board still has one In Progress section

#### Scenario: The top-level stages cannot be added or removed

- **WHEN** a person edits a board's flows
- **THEN** the four stage columns remain fixed
- **AND** refinement happens by splitting a column

### Requirement: A card is one item with one placement per board

A card SHALL keep its identity, history and relationships when it moves. Its board and cell SHALL be a placement, not a copy of the item.

#### Scenario: A card moves between cells

- **WHEN** a card moves from Backlog to Dev
- **THEN** it is the same card with the same id and history
- **AND** its placement now names the Dev cell

#### Scenario: A card is on two boards

- **WHEN** the same card is placed on two boards
- **THEN** each board has its own placement
- **AND** editing the card on one board is visible on the other

### Requirement: An initiative's section is derived from its work

An initiative's status and section SHALL be derived from the rollup of the leaves below it. They SHALL NOT be fields a person enters.

#### Scenario: The work below moves

- **WHEN** every leaf below an initiative reaches Done
- **THEN** the initiative reads as Done without a status edit

#### Scenario: The work is partly under way

- **WHEN** one leaf below an initiative is In Progress and another is Backlog
- **THEN** the initiative reads as In Progress
- **AND** the Backlog leaf still counts in the rollup's size

### Requirement: An initiative has no estimate of its own

An initiative's size SHALL be the sum of the sizes of the items below it. An estimate SHALL NOT be accepted on the initiative itself.

#### Scenario: An initiative is given an estimate

- **WHEN** a caller tries to write an estimate on an initiative
- **THEN** the field is refused
- **AND** a card's own estimate remains available

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label and a colour, and MAY carry one icon from the app's curated set. When set, the icon SHALL stand beside the type's name in the type's colour on the card face and in the type menu. When absent or not recognised, nothing SHALL be drawn in its place. The icon SHALL be a label only: it SHALL NOT affect columns, status, rollup, WIP, filters or metrics. The built-in None type SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG**
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** a type carries no icon
- **THEN** its chip and menu row read exactly as they did before, name and colour only

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** they can pick an icon or clear it to none, beside the name and colour

### Requirement: The board bar offers Edit layout before Board settings

The board bar SHALL offer **Edit layout** before **Board settings**, in the bar and in the narrow-window menu alike, and the command palette's action SHALL use the same words. **Edit layout** SHALL open the lane and flow editor; **Board settings** SHALL open the settings dialog. Their permissions SHALL NOT change.

#### Scenario: The pair, in order

- **WHEN** a person reads the board bar on a board they may design and set up
- **THEN** **Edit layout** stands before **Board settings**

#### Scenario: The narrow window

- **WHEN** the bar's actions step into the More actions menu
- **THEN** **Edit layout** still precedes **Board settings** there
