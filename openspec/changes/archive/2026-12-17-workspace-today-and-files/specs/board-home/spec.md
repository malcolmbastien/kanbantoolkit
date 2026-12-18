## ADDED Requirements

### Requirement: Recent boards live on Today, not Workspace Home

The Workspace Home Boards tab SHALL keep Favourites shortcuts when it has favourites and SHALL NOT
render Recent boards. Recent boards SHALL be shown on the Today view. Opening a board SHALL still
record the visit once per board, newest first, in this browser.

#### Scenario: Workspace Home shows favourites only

- **WHEN** a person has a favourite board and recently opened boards
- **THEN** Workspace Home shows Favourites
- **AND** Workspace Home has no Recent boards section

#### Scenario: Today shows recent boards

- **WHEN** the same person opens Today
- **THEN** Today lists the recent boards in newest-first order
