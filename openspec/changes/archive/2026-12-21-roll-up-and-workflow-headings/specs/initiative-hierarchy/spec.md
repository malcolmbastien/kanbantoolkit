## MODIFIED Requirements

### Requirement: A nested initiative does not also serve an objective

An initiative with a parent SHALL inherit its parent's objective through the decomposition and
SHALL NOT be mapped separately. Its Relationships tab SHALL NOT offer an objective picker or an
empty **Strategic impact** notice. When its chain serves an objective, the **Roll up into** section
SHALL show that inherited objective as a read-only link; with no mapped ancestor, the section
SHALL be omitted.

#### Scenario: A nested initiative in the Strategic impact section

- **WHEN** a person reads the Relationships tab of a nested initiative whose root serves an objective
- **THEN** the Roll up into section shows that inherited objective as a link to its portfolio board
- **AND** it offers no objective picker and no empty Strategic impact notice

#### Scenario: Nested initiative with no objective

- **WHEN** a person reads the Relationships tab of a nested initiative whose chain serves no objective
- **THEN** no Roll up into or Strategic impact section is drawn

### Requirement: An objective on a card's chain opens its portfolio board

When a card or initiative serves an objective, its card in **Relationships → Roll up into** SHALL
open a portfolio board at that objective: the current portfolio board if on one, else the first
active portfolio board. The drawer SHALL close and the objective SHALL be brought into view. With
no portfolio board, the card SHALL remain non-actionable and say objectives live on a portfolio
board.

#### Scenario: From a team or program board

- **WHEN** a person opens a mapped initiative or a card beneath it and chooses its objective card
- **THEN** the portfolio board loads and its strategy map brings that objective into view
- **AND** the side drawer is closed

#### Scenario: Already on a portfolio board

- **WHEN** the reader is already on a portfolio board and chooses the objective card
- **THEN** the board stays in place and scrolls to that objective

#### Scenario: No portfolio board exists

- **WHEN** the workspace has no portfolio board
- **THEN** the objective card is not actionable and says objectives live on a portfolio board

### Requirement: Relationships leads with the connected objective

The **Relationships** tab SHALL show a connected objective as one rounded **Roll up into** table:
an indigo target row labelled **Objective** with title, period and portfolio board, then the
**Rolls up to** chain rows in the same table, each naming its issue type and kind, then
**Parent**. A root initiative keeps its editable picker, key results and progress; a card or
nested initiative shows an inherited objective as a link. With no objective, the chain alone
stands as **Rolls up to**.

#### Scenario: A card with an inherited objective

- **WHEN** a person opens Relationships for a card beneath a mapped initiative
- **THEN** one Roll up into table holds the labelled objective row followed by the chain rows, beginning with the mapped initiative
- **AND** each chain row names its issue type and kind
- **AND** no separate Rolls up to heading is drawn
- **AND** choosing the objective row opens that objective on the portfolio board

#### Scenario: A nested initiative with no mapped ancestor

- **WHEN** a person opens Relationships for a nested initiative whose chain serves no objective
- **THEN** no Roll up into section is drawn
- **AND** the chain stands alone as Rolls up to above Parent
