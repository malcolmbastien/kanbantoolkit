## MODIFIED Requirements

### Requirement: Linked workflows draw their own bands

A linked workflow SHALL appear as its own band on the program board. An initiatives flow SHALL draw
the initiative summary read-only; a cards flow SHALL draw its lanes and cards as an editable cards
workflow. The owning board's WIP policy and exit criteria SHALL apply. Each band SHALL name its board
and workflow, keep an **Open board** action, and offer unlinking in Edit layout.

#### Scenario: A linked cards workflow

- **WHEN** a program board links a team's cards workflow
- **THEN** its band shows that workflow's lanes and cards, not the board's initiatives or other cards flows
- **AND** cards can be moved, added, opened and edited from the band under the owning board's rules
- **AND** the band names the board and the cards flow

#### Scenario: Editing a linked cards workflow's design

- **WHEN** a person enters Edit layout on the program board
- **THEN** the linked cards band offers its workflow appearance and lane design controls
- **AND** saving updates the workflow on its owning board

#### Scenario: Unlinking a workflow

- **WHEN** a person unlinks one workflow in Edit layout
- **THEN** only that workflow's band is removed
