## ADDED Requirements

### Requirement: Board settings includes an Access tab for board administrators

Board settings SHALL include an **Access** tab only when the person is an account Admin or an
Administrator of that board. The tab SHALL present the board's workspace-visible or private setting
and each workspace member's board role, and SHALL save those changes without closing the dialog.

#### Scenario: Board administrator edits access

- **WHEN** an account Admin or board Administrator opens Board settings and chooses Access
- **THEN** the dialog shows the board visibility and board user roles
- **AND** saving reports that the access was saved

#### Scenario: Board manager or reader

- **WHEN** a board Manager, User or Reader opens Board settings where allowed
- **THEN** the Access tab is absent
