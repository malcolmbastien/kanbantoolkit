## ADDED Requirements

### Requirement: Warning issue titles stay whole when the drawer narrows the board

The **Issues with warnings** card SHALL enable its aligned issue-row grid only when the card itself
is at least `44rem` wide. In a narrower container — including when the side drawer narrows the
board — issue rows SHALL wrap and the issue title SHALL wrap whole rather than clipping.

#### Scenario: Opening an issue while the warning card is expanded

- **WHEN** a person clicks an issue title in the expanded Issues with warnings card and the side drawer narrows the board
- **THEN** the issue row switches to the wrapping layout
- **AND** the issue title stays whole without being clipped
