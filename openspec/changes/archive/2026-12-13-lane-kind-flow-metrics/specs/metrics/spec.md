## MODIFIED Requirements

### Requirement: Flow efficiency names the working share of a card's life

A card's flow efficiency SHALL be its time in Active lanes divided by its total time since commitment (first exit from Backlog), read to Done or to now. It SHALL be shown in the Flow & History tab while the card is committed, and the Flow screen SHALL report the median flow efficiency across the delivered sample its lead and cycle figures are read from, with that sample's count. Time before commitment SHALL NOT enter either side.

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

## ADDED Requirements

### Requirement: Lead time is committed to done, cycle time is In Progress to done

Lead time SHALL be measured from commitment (first exit from Backlog; creation for a card made into a committed column) to Done. Cycle time SHALL be measured from first entry to In Progress to Done; a card that never enters In Progress SHALL carry no cycle time. Both SHALL be derived from recorded moves, and every figure SHALL name its sample.

#### Scenario: The backlog wait belongs to neither

- **WHEN** a card waits 20 days in Backlog, works 2 days In Progress and is delivered
- **THEN** its lead time reads 2 days and its cycle time reads 2 days

#### Scenario: Delivered without In Progress

- **WHEN** a card moves from Backlog straight to Done
- **THEN** it has a lead time and no cycle time

### Requirement: Backlog health is read apart from delivery

The Flow screen SHALL report the backlog's own health — how many cards sit in Backlog now, and how old they are (median and oldest) — apart from the delivery figures. No backlog card SHALL enter the lead, cycle, throughput or efficiency samples, and backlog age SHALL NOT be charged to team speed.

#### Scenario: An old backlog, a fast team

- **WHEN** the backlog holds old cards while committed work delivers quickly
- **THEN** backlog health shows the old backlog
- **AND** the lead and cycle figures still read only the committed work
