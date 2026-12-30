## MODIFIED Requirements

### Requirement: Today opens from the workspace dashboard

The app SHALL offer a Today view named by `view=today` in the URL and restored on reload and
back/forward. It SHALL be reachable from the **Today** entry in the shared workspace rail on
Workspace Home, Today, Files and Workspace settings, apart from the board actions, and from the
**Today** command in the command palette. It SHALL NOT be offered from the top bar or the phone's
**More** sheet.

#### Scenario: Opening Today

- **WHEN** a person opens `/app?view=today`
- **THEN** the Today heading and panels are visible
- **AND** the URL still names `view=today`

#### Scenario: Today from Workspace Home

- **WHEN** a person opens Workspace Home and chooses Today in its workspace rail
- **THEN** the Today view opens
- **AND** a board's open side panels do not remain over it

#### Scenario: Today from the command palette

- **WHEN** a person chooses Today in the command palette
- **THEN** the Today view opens

#### Scenario: Not in the chrome

- **WHEN** a person looks at the top bar or the phone's More sheet
- **THEN** no Today entry is offered there
- **AND** a board Dashboard offers no Today entry
