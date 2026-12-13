# metrics Specification

## Purpose

Defines the Flow view's readings: what is counted, over which work, and what the view refuses to
invent.

## Requirements

### Requirement: Flow readings come from recorded moves

Cycle time, throughput and work in progress SHALL be derived from the card movement history the
server records, never from a separate metrics table. A card that has not moved SHALL NOT receive a
synthetic cycle time.

#### Scenario: A card with no moves

- **WHEN** a card has never moved between columns
- **THEN** it is not part of a cycle-time sample

### Requirement: A reading names its window and sample

A flow reading SHALL state the window it covers and the number of cards behind it. A sample below the
view's minimum SHALL be shown as insufficient rather than as a percentile.

#### Scenario: A young board

- **WHEN** fewer cards have completed than the minimum sample
- **THEN** the view says the sample is too small
- **AND** it does not print a percentile

### Requirement: Flow is per cards flow

The Flow view SHALL read one board's cards flows, keeping each flow's own columns and cards apart, and
SHALL NOT count initiatives or archived work as throughput.

#### Scenario: Two cards flows on one board

- **WHEN** a board carries two cards flows
- **THEN** each flow's moves are read against its own columns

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
