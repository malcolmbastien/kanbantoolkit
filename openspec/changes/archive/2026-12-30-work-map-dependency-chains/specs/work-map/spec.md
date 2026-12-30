## ADDED Requirements

### Requirement: Team Work maps follow live cross-team dependency chains

On a team board, the Work map SHALL follow open upstream dependencies from its live initiatives
and their live delivery cards across boards, with cycle protection. Each external target becomes
one read-only **external blocker** node with title, stage, board/team name and kind, and its
assignees or **Unassigned**. Same-board, completed, archived or closed targets SHALL NOT appear.

#### Scenario: A cross-team chain with an unassigned blocker

- **WHEN** local work waits on external work, which waits on another unassigned external item
- **THEN** both external items become blocker nodes connected in order from the local initiative
- **AND** the assigned blocker names its people and team and the unassigned blocker says **Unassigned**
- **AND** a local card with no local initiative ancestor contributes no people or dependency chain

#### Scenario: Finished and local targets

- **WHEN** a link points at completed or archived work, or at work placed on the current board
- **THEN** no external blocker node or dependency edge is drawn for it

#### Scenario: A blocker with no board

- **WHEN** a followed blocker has no placement on any board
- **THEN** it appears as one blocker node tagged **No board**
- **AND** repeated graph builds yield the same nodes and edges

### Requirement: External blocker nodes are readable in Map, List, search and inspector

The Work map SHALL show external blockers and dependency edges in Map, List, search, the summary
and legend, and a read-only blocker inspector with team, stage, owners (or unassigned notice),
**Waits on** and **Required by** naming local waiter cards via their initiative.

#### Scenario: Blocker search and list parity

- **WHEN** a person searches for an external person, team or **Unassigned**
- **THEN** matching blocker nodes light with the waiting local work and related blockers
- **AND** List shows the same blockers beneath each initiative with team tag and assignment

#### Scenario: Reading the blocker chain

- **WHEN** a person selects an external blocker
- **THEN** the inspector shows its team, stage and owners or unassigned notice
- **AND** it lists the upstream blockers it waits on and the local or external work that requires it

#### Scenario: Map remains read-only

- **WHEN** a person selects, searches or lists external blockers
- **THEN** the workspace is unchanged and no card menu or edit action is offered
