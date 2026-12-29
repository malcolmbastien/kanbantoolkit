## ADDED Requirements

### Requirement: Flow reads delivery work only

The Flow view SHALL read only the board's delivery flows and their delivery moves. A discovery flow and any option, move, blockage or abandonment in it SHALL NOT contribute throughput, WIP, cycle time, lead time, flow efficiency or any Flow chart. A Program board's Flow SHALL ignore discovery flows when comparing linked workflows.

#### Scenario: Discovery work moves

- **WHEN** an option moves from Ideas to Explore and then to Ready to commit
- **THEN** no Flow reading or chart changes

#### Scenario: A program links a board with discovery

- **WHEN** a Program board's Flow compares linked workflows
- **THEN** discovery flows are not among the compared workflows

## MODIFIED Requirements

### Requirement: Flow efficiency names the working share of a card's life

A card's flow efficiency SHALL be its unblocked Active-lane time divided by its total time since commitment. Blocked time counts as waiting (denominator only); time before commitment enters neither side. It SHALL show in Flow & History while committed, and the Flow screen SHALL report its median across the delivered sample, with the count.

#### Scenario: A card that mostly waited

- **WHEN** a card enters Committed, spends 3 days in a queue lane and 1 day active, then is delivered
- **THEN** its flow efficiency reads 25%

#### Scenario: Backlog is not the team's wait

- **WHEN** an option spends 30 days in discovery, then commits and spends 1 day active before delivery
- **THEN** its flow efficiency reads 100%, not 1/31

#### Scenario: No recorded time yet

- **WHEN** an option is still in discovery and has not been committed
- **THEN** it carries no flow efficiency rather than a misleading zero

#### Scenario: The board's figure follows the window

- **WHEN** the Flow screen's window narrows the delivered sample
- **THEN** flow efficiency is the median over that same narrowed sample

#### Scenario: Blocked in an Active lane is waiting

- **WHEN** a committed card spends 2 days blocked in an Active lane and 2 days working there, then is delivered
- **THEN** its flow efficiency reads 50%

### Requirement: Lead time is committed to done, cycle time is In Progress to done

Lead time SHALL be measured from commitment (first entry into a delivery flow's Committed stage from discovery; creation for an item made in a committed delivery stage) to Done. Cycle time SHALL be measured from first entry to In progress to Done; a card that never enters In progress SHALL carry no cycle time. Both SHALL be derived from recorded moves, discovery time before commitment SHALL enter neither, and every figure SHALL name its sample.

#### Scenario: The backlog wait belongs to neither

- **WHEN** an option waits 20 days in discovery, then commits and works 2 days In progress before delivery
- **THEN** its lead time reads 2 days and its cycle time reads 2 days

#### Scenario: Delivered without In Progress

- **WHEN** a card moves from Committed straight to Done
- **THEN** it has a lead time and no cycle time

## REMOVED Requirements

### Requirement: Backlog health is read apart from delivery

**Reason**: Backlog is no longer a delivery stage; uncommitted work belongs to discovery and that reading is outside delivery Flow for now.

**Migration**: The Flow screen stops reporting Backlog Waiting, Median age and Oldest; Lead time, cycle time, throughput, WIP and flow efficiency read delivery moves only.
