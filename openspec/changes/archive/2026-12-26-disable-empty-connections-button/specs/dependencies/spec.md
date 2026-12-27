## ADDED Requirements

### Requirement: A card with no connections disables the drawer Connections button

The side drawer's **Connections** button SHALL be disabled when the item has no hierarchy or
dependency edge touching it anywhere in the workspace. Attribution and description mentions SHALL
NOT count as connections. The disabled button SHALL stay visible with a title explaining the item
has no connections, and SHALL not scope the lens.

#### Scenario: Opening a card with no connections

- **WHEN** a person opens a card with no decomposition edge and no dependency link
- **THEN** its drawer shows the Connections button disabled with a no-connections title
- **AND** the general Connections toggle remains available for the board

#### Scenario: Opening a connected card

- **WHEN** a person opens a card that has a parent, child, blocker or dependent
- **THEN** its drawer Connections button is enabled
