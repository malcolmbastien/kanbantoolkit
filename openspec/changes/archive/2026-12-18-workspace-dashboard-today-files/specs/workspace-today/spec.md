## REMOVED Requirements

### Requirement: Today opens from a board dashboard

**Reason**: Today is workspace-level work, so its door belongs on the workspace dashboard (Workspace Home), not an individual board's Dashboard.

**Migration**: See **Today opens from the workspace dashboard** below.

## ADDED Requirements

### Requirement: Today opens from the workspace dashboard

The app SHALL offer a Today view named by `view=today` in the URL and restored on reload and back/forward. It SHALL be reachable from the **Workspace Home** header and SHALL NOT be offered from the top bar, the command palette or the phone's **More** sheet.

#### Scenario: Opening Today

- **WHEN** a person opens `/app?view=today`
- **THEN** the Today heading and panels are visible
- **AND** the URL still names `view=today`

#### Scenario: Today from Workspace Home

- **WHEN** a person opens Workspace Home and chooses Today
- **THEN** the Today view opens
- **AND** a board's open side panels do not remain over it

#### Scenario: Not in the chrome

- **WHEN** a person looks at the top bar, the command palette or the phone's More sheet
- **THEN** no Today entry is offered there
- **AND** a board Dashboard offers no Today entry
