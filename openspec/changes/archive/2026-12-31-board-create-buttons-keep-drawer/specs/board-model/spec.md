## ADDED Requirements

### Requirement: Board create buttons keep an open drawer and act on click

With a board side drawer open, pressing an embedded **Add card**, **Add option** or **Add
initiative** footer, the Discovery **Option** button or the secondary-bar **Card** / **Initiative**
actions SHALL leave the drawer and item count unchanged. Completing the click SHALL create the new
item and show it in the drawer. These actions SHALL trigger only on click, never on mouse down.

#### Scenario: Pressing a board create button while a drawer is open

- **WHEN** a person presses and holds an embedded or secondary-bar create button while a card drawer is open
- **THEN** the open drawer stays visible and no item is created yet
- **AND** releasing the click creates one new item and opens it in the drawer

#### Scenario: Clicking empty board ground still dismisses the drawer

- **WHEN** a person presses empty board ground rather than a create button
- **THEN** the open side drawer dismisses as before
