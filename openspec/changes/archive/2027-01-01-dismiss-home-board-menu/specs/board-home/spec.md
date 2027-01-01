## ADDED Requirements

### Requirement: Workspace Home board menus dismiss on an outside press

A Workspace Home board card's kebab menu SHALL dismiss when a person presses outside the menu or
its trigger, leaving the board closed and the page in place.

#### Scenario: Pressing outside the board menu

- **WHEN** a board card's kebab menu is open and the person presses elsewhere on Workspace Home
- **THEN** the menu closes
- **AND** the board does not open

#### Scenario: Pressing the trigger again

- **WHEN** a board card's kebab menu is open and the person presses its kebab trigger
- **THEN** the menu closes without reopening
