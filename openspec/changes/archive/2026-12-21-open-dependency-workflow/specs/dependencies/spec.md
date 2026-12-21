## ADDED Requirements

### Requirement: The dependency workflow shows only live waits

The **Dependencies from other boards** workflow SHALL include only crossing links whose derived
dependency state is open: neither the external dependency nor the card here is Done. Resolved
links SHALL leave the workflow, its boundary cards and its dependency connectors, while remaining
in the card's **Relationships** drawer. Each entry's **Waited on by** list SHALL name only cards
that still wait on it. When no live crossing link remains, the workflow SHALL NOT be drawn.

#### Scenario: The external dependency reaches Done

- **WHEN** a dependency's external item moves to Done while the card here has not finished
- **THEN** the dependency and its boundary card leave the workflow
- **AND** no connector is drawn to it
- **AND** the card's waiting-on count drops by one
- **AND** the link remains readable in the card's Relationships drawer

#### Scenario: The card here reaches Done

- **WHEN** a card on this board reaches Done while its external dependency is still open
- **THEN** that closed link no longer appears in the workflow or names the finished card under Waited on by
- **AND** when no other open link touches that dependency, its entry leaves the workflow

#### Scenario: No live waits remain

- **WHEN** every crossing link on the board is satisfied or closed
- **THEN** the **Dependencies from other boards** workflow is not drawn
