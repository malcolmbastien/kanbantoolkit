## ADDED Requirements

### Requirement: A Full card lists its dependency links

A Full card with at least one non-archived dependency link SHALL show a **Links (N)** section
below its footer, and below its exit-criteria checklist when both are drawn. It SHALL list the
links in two ordered groups: **Depends on** (*must finish first*) for items this card waits on,
then **Waiting on this** (*waiting on this card*) for items that wait on it.

#### Scenario: Both directions on a Full card

- **WHEN** a Full card waits on one item and another item waits on it
- **THEN** its **Links (2)** section lists the blocker under **Depends on** and the dependent under **Waiting on this**, each with its stage pill

### Requirement: A card-face link row names its item and stage

Each link row SHALL name the linked item with its current stage pill, using the Relationships
drawer's stage labels and palette. Satisfied and closed links SHALL be listed; archived linked
items SHALL stay in the drawer only. Summary, Compact and Mini SHALL NOT draw the list.

#### Scenario: Satisfied and closed links

- **WHEN** a linked item has reached Done or the card itself has finished
- **THEN** the link still appears in **Links (N)** with its stage pill
- **AND** it does not increase the open **Waiting on N** count

#### Scenario: Archived links

- **WHEN** a dependency points to an archived item
- **THEN** the archived item does not appear in the card-face **Links** section and remains in the drawer

#### Scenario: Other detail levels

- **WHEN** the board is drawn at Summary, Compact or Mini detail
- **THEN** no card-face **Links** section is drawn

### Requirement: Dependency link rows open the linked item

Each card-face dependency link row SHALL mark when the linked item lives on another board and
SHALL open that item where it lives, navigating to its board when needed, without opening or
dragging the card the row sits on. Rows SHALL be disabled when the card is locked, inert or
read-only.

#### Scenario: Opening a linked item

- **WHEN** a person presses a link row for an item on another board
- **THEN** that board opens with the linked item's drawer open
- **AND** the card carrying the row does not open or drag

#### Scenario: Locked, filtered or read-only

- **WHEN** the card is locked, inert or read-only
- **THEN** its Full link rows remain readable but disabled
