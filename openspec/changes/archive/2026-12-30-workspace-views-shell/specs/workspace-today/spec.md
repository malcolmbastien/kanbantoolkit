## MODIFIED Requirements

### Requirement: Today opens from the workspace dashboard

The app SHALL offer a Today view named by `view=today` in the URL and restored on reload and back/forward. It SHALL be reachable from the **Today** entry in the shared workspace rail on Workspace Home, Today, Files and Workspace settings, apart from the board actions, and SHALL NOT be offered from the top bar, the command palette or the phone's **More** sheet.

#### Scenario: Opening Today

- **WHEN** a person opens `/app?view=today`
- **THEN** the Today heading and panels are visible
- **AND** the URL still names `view=today`

#### Scenario: Today from Workspace Home

- **WHEN** a person opens Workspace Home and chooses Today in its workspace rail
- **THEN** the Today view opens
- **AND** a board's open side panels do not remain over it

#### Scenario: Not in the chrome

- **WHEN** a person looks at the top bar, the command palette or the phone's More sheet
- **THEN** no Today entry is offered there
- **AND** a board Dashboard offers no Today entry

## ADDED Requirements

### Requirement: Today wears the shared workspace shell

Today SHALL sit inside the shared workspace rail with Today current. Recent boards SHALL use the shared board-kind badges in a compact three-column grid. The My work pulse SHALL render as five tinted reading cells above the review table, and Watched cards and Watched updates SHALL stay in the two-column layout.

#### Scenario: Reading Today beside the rail

- **WHEN** a person opens Today
- **THEN** the rail is visible with Today marked as current
- **AND** each Recent boards entry carries a separate Team, Program or Portfolio kind badge

#### Scenario: The pulse reads as cells

- **WHEN** the current person has assigned work
- **THEN** All issues, Open cards, Due this week, Overdue and Blocked are shown as five compact reading cells
- **AND** choosing a cell still narrows the Items to review table
