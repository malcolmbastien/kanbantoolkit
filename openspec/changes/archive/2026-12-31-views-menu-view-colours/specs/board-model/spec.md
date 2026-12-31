## ADDED Requirements

### Requirement: The Views menu uses each view's own colour

The wide top bar's **Views** menu SHALL show each view's icon in that view's colour, and the active
choice SHALL wear that view's colour tint rather than a shared indigo.

#### Scenario: Opening the Views menu

- **WHEN** a person opens the Views menu
- **THEN** Dashboard, Timeline, Planning, Flow, Work map, Archive and Search each show their own icon colour

#### Scenario: Reading the active view in the menu

- **WHEN** Work map is the active view and its row is shown in the menu
- **THEN** that row wears Work map's cyan tint and text, with the check inheriting that colour
