## ADDED Requirements

### Requirement: Every demo board is organized by category and labels

Every demo board SHALL belong to a live workspace category, and SHALL carry at least two workspace
labels. Every non-General demo category SHALL be used by at least one board, and every demo label
SHALL be used by at least two boards.

#### Scenario: Browsing the home rail

- **WHEN** a person opens Workspace Home in the demo
- **THEN** every category and label in the rail has boards, and selecting one narrows the library
- **AND** every board card shows its category and labels

#### Scenario: Inspecting the demo contract

- **WHEN** the unit suite validates the demo dataset
- **THEN** it fails if a board has no live category, fewer than two labels, or a category or label
  falls out of use

### Requirement: Delivered history is balanced across teams and programmes

Every demo team and programme board with Planning SHALL carry delivered initiative history, and
both team boards SHALL carry Done cards and archived Done work. The main delivery boards SHALL carry
enough varied history for both Planning forecast questions to answer on first visit.

#### Scenario: Opening Planning on each board

- **WHEN** a person opens Planning on Team Atlas, Team Nova, Digital line of business, Product
  Delivery or Growth value stream
- **THEN** each board has delivered initiatives in its history
- **AND** Team Atlas and Growth value stream answer their forecasts without a thin-history refusal

#### Scenario: A programme board with one delivered outcome

- **WHEN** a person opens Planning for Digital line of business over six months
- **THEN** the empty window and forecast refusal are shown in words, without invented dates
