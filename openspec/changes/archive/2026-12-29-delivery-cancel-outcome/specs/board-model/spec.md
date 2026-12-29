## MODIFIED Requirements

### Requirement: There is no bulk Archive done action

A board SHALL NOT offer an **Archive done** button in its secondary bar or in its handheld Board
actions sheet. Finished work SHALL continue to file automatically after a week, and an item SHALL
still be archived, cancelled or discarded from its own menu.

#### Scenario: A wide board's secondary bar

- **WHEN** a person reads a board's secondary bar
- **THEN** there is no **Archive done** button

#### Scenario: A handheld Board actions sheet

- **WHEN** a person opens Board actions on a handheld screen
- **THEN** the sheet offers no Archive done row

#### Scenario: Finished work files automatically

- **WHEN** finished work is older than a week
- **THEN** it files automatically

#### Scenario: An item can still be filed from its menu

- **WHEN** a person archives, cancels or discards one item from its own menu
- **THEN** the item leaves the board

### Requirement: The drawer More actions open in an anchored pop-up menu

The card drawer's **More** control SHALL open its actions in a small pop-up menu anchored to the
control, not an expanding block that moves the drawer. Opening or closing it SHALL NOT shift the
drawer's content. The menu SHALL keep the existing actions, wording, disabled reasons and
confirmations. Escape SHALL close it without closing the drawer and restore focus to **More**; an
outside click, scroll or resize SHALL close it, and choosing an action closes it first.

#### Scenario: Opening More on a card

- **WHEN** a person opens a card in the drawer and presses **More**
- **THEN** a small menu opens beside the More control with Duplicate, Cancel and Delete for an in-play delivery card
- **AND** the title, fields and tabs in the drawer do not move
- **AND** the menu stays inside the viewport

#### Scenario: Escape or clicking away

- **WHEN** the menu is open and the person presses Escape
- **THEN** the menu closes, the drawer stays open, and focus returns to More
- **WHEN** the person clicks outside the menu
- **THEN** the menu closes without closing the drawer

#### Scenario: Choosing an action

- **WHEN** the person chooses Cancel, Discard, Archive, Duplicate or Delete from the menu
- **THEN** the menu closes first and the action runs with its existing confirmation and result

#### Scenario: An unavailable action

- **WHEN** Duplicate is not allowed for the item or **More** is opened on a completed item
- **THEN** the unavailable action keeps its stated reason or the menu offers Archive instead of Cancel or Discard

## ADDED Requirements

### Requirement: Unfinished delivery work is cancelled

On a delivery board, the card menu, drawer More menu and bulk bar SHALL label filing a live unfinished
card or initiative **Cancel**, never **Discard**, and its confirmation SHALL ask an optional reason
with **Keep** as the dismissal. Confirming SHALL leave the board, record the item in the board's
Archive as **Cancelled** and write a `cancelled` history entry with the reason.

#### Scenario: Cancelling a delivery card

- **WHEN** a person cancels an unfinished delivery card with the reason Superseded by the new invoice flow
- **THEN** the menu and drawer offered Cancel and no Discard or Archive
- **AND** the item leaves the board, the Archive row reads Cancelled, and its history reads Cancelled with the reason
- **AND** restoring it returns it to its cell

#### Scenario: Cancelling a parent

- **WHEN** a person cancels an unfinished delivery initiative that has children
- **THEN** the confirmation names the cascade and explains that finished work is archived and unfinished work cancelled
- **AND** the finished children are archived and the unfinished children are cancelled

#### Scenario: A mixed selection

- **WHEN** a person cancels a selection containing finished and unfinished delivery work
- **THEN** the finished work is archived and the unfinished work is recorded as Cancelled

### Requirement: Cancelled delivery work reads as cancelled

A cancelled delivery item SHALL be left out of progress rollups and initiative health SHALL report it
as **1 cancelled** or **N cancelled** with a reason saying it was cancelled. The drawer SHALL badge
the child as `cancelled` and the archived item banner SHALL read **Cancelled**.

#### Scenario: A cancelled child under an initiative

- **WHEN** an unfinished card under an initiative is cancelled
- **THEN** the initiative's health reads 1 cancelled and not 1 discarded
- **AND** the drawer labels the child cancelled
