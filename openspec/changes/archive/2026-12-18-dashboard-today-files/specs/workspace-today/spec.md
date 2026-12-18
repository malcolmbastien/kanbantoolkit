## REMOVED Requirements

### Requirement: Today is a named workspace view

**Reason**: Today is no longer offered from the top bar, command palette or phone More sheet; it is reached from a board Dashboard.

**Migration**: See **Today opens from a board dashboard** below.

## ADDED Requirements

### Requirement: Today opens from a board dashboard

The app SHALL offer a Today view named by `view=today` in the URL and restored on reload and back/forward. It SHALL be reachable from a board's **Dashboard** header and SHALL NOT be offered from the top bar, the command palette or the phone's **More** sheet.

#### Scenario: Opening Today

- **WHEN** a person opens `/app?view=today`
- **THEN** the Today heading and panels are visible
- **AND** the URL still names `view=today`

#### Scenario: Today from a board

- **WHEN** a person opens a board's Dashboard and chooses Today
- **THEN** the Today view opens
- **AND** a board's open side panels do not remain over it

#### Scenario: Not in the chrome

- **WHEN** a person looks at the top bar, the command palette or the phone's More sheet
- **THEN** no Today entry is offered there
