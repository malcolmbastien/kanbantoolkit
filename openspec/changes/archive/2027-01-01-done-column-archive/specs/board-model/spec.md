## REMOVED Requirements

### Requirement: There is no bulk Archive done action

**Reason**: Automatic filing is removed so Done can hold finished work for as long as a team needs,
and teams need a deliberate way to clear a Done column without filing each card separately.

**Migration**: The column-local **Archive done** requirement below replaces it. A board-wide
Archive done button is still absent from the secondary bar and handheld Board actions sheet.

## ADDED Requirements

### Requirement: Finished work is never archived automatically

Finished work SHALL stay on its board until a person files it. No timer, workspace opening,
workspace setting, stored age or product constant SHALL archive, cancel or discard an item on its
own. `resolvedAt` SHALL still record when a card entered a Done stage and clear when it leaves,
but elapsed time alone SHALL NOT move any item into the Archive.

#### Scenario: Finished work stays live

- **WHEN** a card has been in Done for more than a week and the workspace opens
- **THEN** the card is still live in Done and is not in the Archive

#### Scenario: No age setting

- **WHEN** a person reads the Archive view or Board settings
- **THEN** there is no auto-archive age or setting to change

## ADDED Requirements

### Requirement: A Done column archives its finished cards

Each delivery cards flow’s top-level Done column header SHALL offer an **Archive done** action in
read mode when that column contains live cards. Activating it SHALL ask for confirmation naming the
number of cards and file the live cards placed in that column subtree (including split and folded
cells) on that flow only. The cards SHALL be archived, not deleted, and SHALL remain restorable
from the Archive. A folded Done column’s strip SHALL carry the same action.

#### Scenario: Archiving a Done column

- **WHEN** a person activates **Archive done** on a cards flow’s Done column with three live cards
- **THEN** the confirmation names three cards
- **AND** confirming archives those three cards, leaving the Done column empty
- **AND** the Archive lists each card as Completed and can restore it

#### Scenario: Scoped to one workflow

- **WHEN** a board has two cards flows and both have live cards in Done
- **THEN** archiving Done in one flow files only that flow’s cards
- **AND** the other flow’s Done cards stay in place

#### Scenario: Split and folded cells are included

- **WHEN** Done is split into cells, or one of its cells is folded
- **THEN** the header action files every live card in the column subtree
- **AND** a folded Done column keeps the archive action on its strip

#### Scenario: Individual filing remains

- **WHEN** a person archives, cancels or discards one item from its own menu
- **THEN** the item leaves the board as before

### Requirement: The Done archive action appears only where it applies

The Done column archive action SHALL be absent in Edit layout, for an archived board, for a person
without write permission, when the column has no live cards, and on the discovery and initiatives
flows. It SHALL NOT be added to the board’s secondary bar or handheld Board actions sheet.

#### Scenario: No action where it does not apply

- **WHEN** the column has no live cards, the board is archived, the person cannot write, the board
  is in Edit layout, or the flow is discovery or initiatives
- **THEN** no Done archive action is offered

#### Scenario: No board-wide action

- **WHEN** a person reads the board’s secondary bar or opens the handheld Board actions sheet
- **THEN** neither offers an **Archive done** control
