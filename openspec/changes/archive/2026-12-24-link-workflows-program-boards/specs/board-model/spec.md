## REMOVED Requirements

### Requirement: The Linked boards header states only its roll-up count

**Reason**: Program boards now link workflows rather than whole boards, so the section is
**Linked workflows** and counts workflows.

**Migration**: See **Program boards link specific workflows** below.

## ADDED Requirements

### Requirement: Program boards link specific workflows

A program board SHALL link specific workflows from active candidate boards: a team board offers
its initiatives flow and every cards flow it carries, while a coordination board offers its
initiatives flow. A board may link several workflows from the same board, never the same workflow
twice, and the aggregation graph stays acyclic. Existing links to a board SHALL read as links to
that board's initiatives flow, and deleting a board or a linked flow SHALL remove its links.

#### Scenario: Choosing a team workflow

- **WHEN** a person links a team board's cards workflow to a program board
- **THEN** the link names that board and that cards flow
- **AND** the same board's initiatives flow remains separately linkable

#### Scenario: Duplicate and cyclic links

- **WHEN** a person tries to link the same workflow twice or link a board beneath its own descendant
- **THEN** the link is refused

#### Scenario: Removing linked work

- **WHEN** a linked flow or its board is removed
- **THEN** links to it are removed with it

### Requirement: Linked workflows draw their own bands

A linked workflow SHALL appear as its own band on the program board. An initiatives flow SHALL draw
the initiative summary and a cards flow SHALL draw its lanes and cards read-only. Each band SHALL
name its board and workflow, keep an **Open board** action, and offer unlinking in Edit layout.

#### Scenario: A linked cards workflow

- **WHEN** a program board links a team's cards workflow
- **THEN** its band shows that workflow's lanes and cards, not the board's initiatives or other cards flows
- **AND** cards open and edit here while moving them stays on their own board
- **AND** the band names the board and the cards flow

#### Scenario: Unlinking a workflow

- **WHEN** a person unlinks one workflow in Edit layout
- **THEN** only that workflow's band is removed

### Requirement: Program boards manage linked workflows

The **Linked workflows** section header SHALL state how many workflows roll up there, with one
band per linked workflow. Its link action SHALL open a searchable picker of candidate workflows
that links the chosen board and flow. The Boards tab in Board settings SHALL list linked and
candidate workflows and offer the same link and unlink actions.

#### Scenario: Linking from the picker

- **WHEN** a person in Edit layout presses **Link a workflow** and chooses a team's cards workflow
- **THEN** a band for that workflow appears and the picker closes

#### Scenario: Toggling from Board settings

- **WHEN** a person checks or unchecks a workflow on the Boards tab
- **THEN** that workflow is linked or unlinked without disturbing the board's other workflow links
