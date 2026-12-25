## ADDED Requirements

### Requirement: Flow definitions and chart explanations stay on demand

The Flow view SHALL keep its time glossary and chart explanations available on demand rather than
as permanently expanded blocks or long always-visible notes. A **Definitions** control SHALL reveal
the glossary defining Created, Committed, Lead time, Cycle time and Flow efficiency, and each
chart panel's info control SHALL reveal that panel's explanation.

#### Scenario: Opening Flow

- **WHEN** a person opens the Flow view
- **THEN** the glossary and per-panel chart notes are not expanded above the charts
- **AND** activating **Definitions** shows the time glossary
- **AND** activating a chart panel's info control shows its explanation

### Requirement: Flow forecast assumptions are revealed on demand

Forecast assumptions SHALL be available through an info control on the Flow forecast cards rather
than printed as long notes beneath the readings. Revealing it SHALL state the trial count, sampled
weeks, weekly throughput assumption and that dependencies are not modelled.

#### Scenario: Forecast assumptions

- **WHEN** a person opens the Flow forecast card's info control
- **THEN** it states the trial count, sampled weeks, weekly throughput assumption and that dependencies are not modelled

### Requirement: Flow exports from the header and names its forecast panel

The delivered-cards CSV export SHALL sit at the top-right of the Flow header card, above the
header readings, and SHALL keep exporting every card delivered in the window. The Flow view's
bottom panel SHALL be titled **Forecast**, distinct from the separate Planning view.

#### Scenario: Export placement

- **WHEN** a person opens the Flow view
- **THEN** **Export CSV** sits at the top-right of the header card above the readings
- **AND** pressing it downloads the delivered cards' CSV

#### Scenario: Forecast panel name

- **WHEN** a person views Flow's lower panel
- **THEN** it is titled **Forecast** and not **Planning**
