## ADDED Requirements

### Requirement: Timeline reads delivery work only

The Timeline SHALL include only work placed in a board's delivery flows. A discovery option, whatever its dates, SHALL NOT appear as a swimlane, row, bar, milestone or entry in the **Items with no dates** tray, and SHALL NOT affect dated, undated or archived counts. Discarding a discovery option SHALL NOT change the Timeline.

#### Scenario: A dated discovery option

- **WHEN** an option in Explore has target start, target end and due dates
- **THEN** Timeline draws no row or marker for it
- **AND** the option is absent from the Items with no dates tray

#### Scenario: Discovery work below an initiative

- **WHEN** an item placed in a discovery flow is a descendant of a top-level initiative
- **THEN** the swimlane omits it and its counts do not include it

#### Scenario: An abandoned option

- **WHEN** an option is discarded from discovery
- **THEN** the Timeline and its archived counts are unchanged
