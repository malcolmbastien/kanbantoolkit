## MODIFIED Requirements

### Requirement: Flow is per cards flow

The Flow view SHALL read one board's cards flows, keeping each flow's own columns and cards apart, and
SHALL NOT count initiatives or archived work as throughput. Initiative delivery history and
forecasting SHALL be read on the separate Planning view, which counts completed initiatives including
archived delivered ones.

#### Scenario: Two cards flows on one board

- **WHEN** a board carries two cards flows
- **THEN** each flow's moves are read against its own columns
