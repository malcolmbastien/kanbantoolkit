## ADDED Requirements

### Requirement: Connection strings follow their cards when a flow scrolls

When a flow scrolls horizontally, its connection strings SHALL follow their endpoints to the
cards’ new positions. Repainting SHALL use cached content-space endpoint boxes with the live
scroll offsets, coalesced to one animation frame. An edge whose endpoint is scrolled completely
outside its flow’s visible area SHALL NOT be drawn until that endpoint returns, and no string
SHALL escape the board content.

#### Scenario: Scrolling a flow horizontally

- **WHEN** a person scrolls a cards flow sideways while the Connections lens is on
- **THEN** the strings ending at cards in that flow move with the cards
- **AND** their start circle and arrow stay on the cards’ edges

#### Scenario: Scrolling an endpoint out of view

- **WHEN** a connected card is scrolled completely outside its flow’s visible area
- **THEN** no string is drawn for that edge
- **AND** the string returns when the card scrolls back into view

#### Scenario: A large board stays responsive

- **WHEN** a large flow is scrolled sideways with many connection endpoints
- **THEN** edge discovery and full-board DOM measurement are not repeated on every scroll frame
- **AND** updates are coalesced into one animation frame
