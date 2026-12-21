## ADDED Requirements

### Requirement: Overview dropdowns align None and keep only one open

In the drawer's Overview fields, the None option in a Priority or Type dropdown SHALL keep an
empty leading slot so its text aligns with the other option labels while drawing no mark. Opening
one of the two dropdowns SHALL close the other; clicking outside or pressing Escape SHALL close
the open menu.

#### Scenario: None alignment

- **WHEN** a person opens a Priority or Type dropdown
- **THEN** None has no glyph or mark
- **AND** its text starts at the same horizontal position as the other options' labels

#### Scenario: Switching dropdowns

- **WHEN** Priority is open and the person opens Type
- **THEN** Priority closes before Type opens
- **AND** only one menu is visible

#### Scenario: Dismissing a menu

- **WHEN** the open Priority menu is dismissed by Escape or an outside click
- **THEN** the menu closes and the drawer stays open
