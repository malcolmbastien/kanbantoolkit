## MODIFIED Requirements

### Requirement: Backlog health is read apart from delivery

The Flow screen SHALL report the backlog's own health — how many cards sit in Backlog now, and how
old they are (median and oldest) — as three labelled readings (Waiting, Median age and Oldest with
the oldest card's title) aligned on one row, apart from the delivery figures. No backlog card SHALL
enter the lead, cycle, throughput or efficiency samples, and backlog age SHALL NOT be charged to
team speed.

#### Scenario: Reading a backlog with old work

- **WHEN** a board holds cards in Backlog
- **THEN** the Flow screen shows Waiting, Median age and Oldest as aligned readings under the
  header figures
- **AND** the Oldest reading names the oldest card

#### Scenario: An old backlog, a fast team

- **WHEN** the backlog holds old cards while committed work delivers quickly
- **THEN** backlog health shows the old backlog
- **AND** the lead and cycle figures still read only the committed work
