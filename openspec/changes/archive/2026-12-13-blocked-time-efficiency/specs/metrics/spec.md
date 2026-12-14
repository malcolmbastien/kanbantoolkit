## MODIFIED Requirements

### Requirement: Flow efficiency names the working share of a card's life

A card's flow efficiency SHALL be its unblocked Active-lane time divided by its total time since commitment. Blocked time counts as waiting (denominator only); time before commitment enters neither side. It SHALL show in Flow & History while committed, and the Flow screen SHALL report its median across the delivered sample, with the count.

#### Scenario: A card that mostly waited

- **WHEN** a card leaves Backlog, spends 3 days in a queue lane and 1 day active, then is delivered
- **THEN** its flow efficiency reads 25%

#### Scenario: Backlog is not the team's wait

- **WHEN** a card spends 30 days in Backlog, then 1 day active and is delivered
- **THEN** its flow efficiency reads 100%, not 1/31

#### Scenario: No recorded time yet

- **WHEN** a card is still in Backlog and has not been committed
- **THEN** it carries no flow efficiency rather than a misleading zero

#### Scenario: The board's figure follows the window

- **WHEN** the Flow screen's window narrows the delivered sample
- **THEN** flow efficiency is the median over that same narrowed sample

#### Scenario: Blocked in an Active lane is waiting

- **WHEN** a committed card spends 2 days blocked in an Active lane and 2 days working there, then is delivered
- **THEN** its flow efficiency reads 50%
