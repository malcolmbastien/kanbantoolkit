## MODIFIED Requirements

### Requirement: Connection strings follow their cards when a flow scrolls

When a flow scrolls horizontally, its connection strings SHALL follow their endpoints to the
cards’ new positions. Repainting SHALL use cached content-space endpoint boxes with the live
scroll offsets, coalesced to one animation frame. Every rendered edge SHALL stay drawn while its
endpoints scroll, including when one is outside the flow’s visible area; the overlay SHALL clip
only at the board content edges.

#### Scenario: Scrolling a flow horizontally

- **WHEN** a person scrolls a cards flow sideways while the Connections lens is on
- **THEN** the strings ending at cards in that flow move with the cards
- **AND** their start circle and arrow stay on the cards’ edges

#### Scenario: Scrolling an endpoint out of view

- **WHEN** a connected card scrolls completely outside its flow’s visible area
- **THEN** its edge stays in the overlay at the card’s scrolled coordinates
- **AND** the edge is not dropped when the card returns

#### Scenario: A large board stays responsive

- **WHEN** a large flow is scrolled sideways with many connection endpoints
- **THEN** edge discovery and full-board DOM measurement are not repeated on every scroll frame
- **AND** updates are coalesced into one animation frame
