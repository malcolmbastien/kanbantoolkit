# demo-workspace Specification

## Purpose

Defines what the browser-only demo and **Reset demo data** seed, so one coherent example
workspace exercises every board type, flow stage, signal, drawer feature, archive outcome and
report on a first visit.

## Requirements

### Requirement: The demo is one coherent full-instance story

The browser demo (and **Reset demo data**) SHALL seed one coherent programme across every board
type, flow family and view, anchored to its fixed demo day so dates and histories remain relative
and repeatable.

#### Scenario: First visit on a team board

- **WHEN** a person opens the demo team board
- **THEN** delivery cards, initiatives, discovery options in every discovery stage, both cards
  flows, WIP signals and cross-board dependencies are present

#### Scenario: First visit on each management view

- **WHEN** a person opens Dashboard, Timeline, Planning, Flow, Work map, Program Flow, Search,
  Archive or Today
- **THEN** each has coherent work, warnings or history to read without first adding data

### Requirement: Demo flows, signals and history span every showcase surface

The demo dataset SHALL include team, program and portfolio boards, a second cards flow, options in
Ideas, Explore and Ready to commit, both cross-board and same-board dependencies, and an over-limit
column. It SHALL also include blocked, overdue, due-before-target, stale and unowned health signals.

#### Scenario: Inspecting the board and warning signals

- **WHEN** the demo dataset is validated by the unit suite
- **THEN** each listed board, flow stage, dependency shape and warning signal is found
- **AND** every seeded item still satisfies the model's coherence rules

### Requirement: Demo work carries the drawer, archive and vocabulary signals

The demo dataset SHALL include exit criteria with partial ticks, inline user and card references, an
external link, note history with a mention, an assignment event, completed, cancelled and discarded
archived work, board activity, initiative categories and tags, plus an unserved objective and
unmapped root initiatives.

#### Scenario: Inspecting the drawer, archive and OKR signals

- **WHEN** the demo dataset is validated by the unit suite
- **THEN** each listed drawer, archive and vocabulary signal is found
- **AND** the coherence assertions still pass

### Requirement: Showcase coverage is guarded

The unit suite SHALL fail when a required demo showcase signal disappears, so data changes cannot
silently flatten a view.

#### Scenario: Removing the only ready-to-commit option

- **WHEN** an edit leaves the demo with no option in Ready to commit
- **THEN** the demo coverage test fails and names the missing signal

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
