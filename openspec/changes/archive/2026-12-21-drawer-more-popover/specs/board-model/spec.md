## ADDED Requirements

### Requirement: The drawer More actions open in an anchored pop-up menu

The card drawer's **More** control SHALL open its actions in a small pop-up menu anchored to the
control, not an expanding block that moves the drawer. Opening or closing it SHALL NOT shift the
drawer's content. The menu SHALL keep the existing actions, wording, disabled reasons and
confirmations. Escape SHALL close it without closing the drawer and restore focus to **More**; an
outside click, scroll or resize SHALL close it, and choosing an action closes it first.

#### Scenario: Opening More on a card

- **WHEN** a person opens a card in the drawer and presses **More**
- **THEN** a small menu opens beside the More control with Duplicate, Discard and Delete for an in-play card
- **AND** the title, fields and tabs in the drawer do not move
- **AND** the menu stays inside the viewport

#### Scenario: Escape or clicking away

- **WHEN** the menu is open and the person presses Escape
- **THEN** the menu closes, the drawer stays open, and focus returns to More
- **WHEN** the person clicks outside the menu
- **THEN** the menu closes without closing the drawer

#### Scenario: Choosing an action

- **WHEN** the person chooses Discard, Archive, Duplicate or Delete from the menu
- **THEN** the menu closes first and the action runs with its existing confirmation and result

#### Scenario: An unavailable action

- **WHEN** Duplicate is not allowed for the item or **More** is opened on a completed item
- **THEN** the unavailable action keeps its stated reason or the menu offers Archive instead of Discard
