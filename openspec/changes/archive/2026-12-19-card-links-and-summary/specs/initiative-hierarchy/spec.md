## ADDED Requirements

### Requirement: An objective on a card's chain opens its portfolio board

When a card or initiative in the hierarchy serves an objective, its objective row under
**Relationships → Rolls up to** SHALL open a portfolio board at that objective. The target SHALL be
the current portfolio board when the reader is on one, else the first active portfolio board in the
workspace. The side drawer SHALL close and the objective SHALL be brought into view. With no
portfolio board in the workspace the row SHALL remain non-actionable and say objectives live on a
portfolio board.

#### Scenario: From a team or program board

- **WHEN** a person opens a mapped initiative or a card beneath it and chooses its objective row
- **THEN** the portfolio board loads and its strategy map brings that objective into view
- **AND** the side drawer is closed

#### Scenario: Already on a portfolio board

- **WHEN** the reader is already on a portfolio board and chooses the objective row
- **THEN** the board stays in place and scrolls to that objective

#### Scenario: No portfolio board exists

- **WHEN** the workspace has no portfolio board
- **THEN** the objective row is not actionable and says objectives live on a portfolio board
