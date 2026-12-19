## MODIFIED Requirements

### Requirement: The board's toolbar is one row on a handheld screen

On a handheld screen the board's toolbar SHALL be one row. It SHALL name the current detail level
and let a person change it, offer the filters with the number that are active, and keep
Connections and Activity under one control.

#### Scenario: The toolbar on a phone

- **WHEN** a person opens a board in a window 390 px wide
- **THEN** the toolbar is one row no taller than 56 px

#### Scenario: Changing the detail level

- **WHEN** the person opens the detail control and chooses Compact
- **THEN** the board is drawn at Compact and the control names Compact
