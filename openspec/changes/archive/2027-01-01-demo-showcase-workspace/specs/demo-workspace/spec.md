## ADDED Requirements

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
