## ADDED Requirements

### Requirement: Agent writes record board activity

Card writes performed through an API token SHALL record the token's name as `via` on the card's
history entry and SHALL write a board-activity event for every board the card is placed on, with
the token owner as actor and the token name as `via`. Creation, updates, moves, promotion,
dependencies, parents, objective mapping and notes SHALL be covered.

#### Scenario: Agent updates a card

- **WHEN** a token named "OpenCode" updates a card on a board
- **THEN** the card's history records the change with the owner and `via "OpenCode"`
- **AND** the board's Activity drawer shows a `card.updated` event with the owner and token name

#### Scenario: Opening Board Activity after an agent write

- **WHEN** an agent creates or changes a card through the API while no browser is open
- **THEN** opening the board's Activity drawer reads the recorded event with the agent's token attribution

### Requirement: History and activity show people and agent marks

Card History and Board Activity SHALL show an authored entry's author photo. When an entry carries
`via`, it SHALL show the token name with a provider mark for a recognised agent provider or a
generic agent mark for an unrecognised name.

#### Scenario: Reading history attribution

- **WHEN** a person opens Flow & History for a card with an authored entry
- **THEN** the entry shows the author's profile photo
- **AND** an entry made through a token shows the token name with the provider's mark, or a generic agent mark for an unknown name
