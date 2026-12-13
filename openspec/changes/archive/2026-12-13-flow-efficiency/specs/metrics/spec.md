## ADDED Requirements

### Requirement: Flow efficiency names the working share of a card's life

A card's flow efficiency SHALL be its time In Progress divided by its total recorded time. It SHALL be shown in the Flow & History tab while the card has recorded time, and the Flow screen SHALL report the median flow efficiency across the delivered sample its lead and cycle figures are read from, with that sample's count.

#### Scenario: A card that mostly waited

- **WHEN** a card spent 3 days in Backlog, 1 day In Progress and was delivered
- **THEN** its flow efficiency reads 25%

#### Scenario: No recorded time yet

- **WHEN** a card was created at the current moment and has not moved
- **THEN** it carries no flow efficiency rather than a misleading zero

#### Scenario: The board's figure follows the window

- **WHEN** the Flow screen's window narrows the delivered sample
- **THEN** flow efficiency is the median over that same narrowed sample
