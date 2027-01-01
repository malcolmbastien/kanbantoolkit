## ADDED Requirements

### Requirement: Flow organises its readings into URL-addressable sections

A team board's Flow view SHALL group its charts into **Cycle time**, **Work in progress** and
**Delivery & forecast** sections, with the summary readings, filters and Export CSV remaining
available above them. The active section SHALL be part of the place in the URL, with the default
section left out, and a reload or shared link SHALL open the same section. Invalid section values
SHALL fall back to the default.

#### Scenario: Switching sections

- **WHEN** a person opens Flow and chooses **Work in progress**
- **THEN** only the work-in-progress readings are shown below the shared header
- **AND** the URL names the section
- **AND** reloading keeps that section open

#### Scenario: A stale section link

- **WHEN** a link names a section this build does not know
- **THEN** Flow opens on the default **Cycle time** section and normalises the URL

#### Scenario: A narrow screen

- **WHEN** Flow is opened on a phone
- **THEN** the section switcher is reachable and every section lays out in one column without
  horizontal page overflow

### Requirement: Stage cycle time reports typical and tail time per delivery stage

For delivered cards in the selected window and scope, Flow SHALL report time spent in each delivery
stage — Committed and In Progress — as median, p85 and p95 days with the stage sample count. Stage
time SHALL exclude discovery and pre-commit time, count time between cells of the same stage as that
stage, and name thin samples using the Flow view's minimum sample rule. A card that never entered a
stage SHALL NOT join that stage's sample.

#### Scenario: Two stages with different durations

- **WHEN** delivered cards spent 2 days in Committed and 5 days in In Progress
- **THEN** Stage cycle time shows both stages with their own median, tail and sample count

#### Scenario: A card skips In Progress

- **WHEN** a card moves from Committed straight to Done
- **THEN** it contributes to Committed time and not to the In Progress sample

### Requirement: Aging WIP by stage compares open work with stage history

Flow SHALL show open delivery cards in their current stage — Committed or In Progress — with the
card's age measured from entering that stage, the current WIP count per stage, and historical
percentile markers for that stage derived from delivered cards in the selected window and scope.
Cards past the stage's p85 SHALL be distinguishable, blocked cards SHALL be marked, and a stage
with no usable history SHALL show ages without invented percentile lines. Selecting a card SHALL
open its drawer.

#### Scenario: Old work in In Progress

- **WHEN** a card has been in In Progress longer than the In Progress p85 for the window
- **THEN** Aging WIP marks it as past that stage's p85
- **AND** clicking it opens the card drawer

#### Scenario: No stage history yet

- **WHEN** no delivered cards exist for a stage in the window
- **THEN** the stage shows its open cards and ages without percentile markers

### Requirement: Stage readings share one sample and ignore discovery

Stage cycle time and the historical percentile markers on Aging WIP SHALL come from the same
delivered-card stage sample for the current window, cards flow and card type filters. Discovery
options, pre-commit time, archived or cancelled work and moves outside the selected scope SHALL NOT
contribute to stage time, samples or aging.

#### Scenario: Discovery options move

- **WHEN** an option moves through the discovery flow
- **THEN** stage cycle time, Aging WIP and the scatter's stage split do not change
