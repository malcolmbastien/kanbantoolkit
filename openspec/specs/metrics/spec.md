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
