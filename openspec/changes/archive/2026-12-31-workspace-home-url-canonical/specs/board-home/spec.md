## ADDED Requirements

### Requirement: Workspace Home is the canonical /app address

The app SHALL write Workspace Home's plain reading as `/app` with no `board` or `view` query.
Workspace-level places (Workspace Home, Today, Files, Workspace settings) SHALL never include a
board id in their URL. Home category, label, band and Templates readings SHALL remain in the query
without `view=boards`, and legacy `/app?view=boards` links SHALL normalise to `/app` while keeping
those readings.

#### Scenario: Opening Workspace Home at /app

- **WHEN** a person opens `/app` with a workspace whose last board is known
- **THEN** the address stays `/app`
- **AND** no `board` or `view=boards` parameter is added

#### Scenario: Normalising a legacy home or board-carrying home link

- **WHEN** a person opens `/app?view=boards` or `/app?board=<id>&view=boards`
- **THEN** the address normalises to `/app`
- **AND** a home category or label query remains intact

#### Scenario: Workspace-level views without a board

- **WHEN** a person opens Today, Files or Workspace settings
- **THEN** the URL names that view without a `board` parameter
