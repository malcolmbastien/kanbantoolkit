## MODIFIED Requirements

### Requirement: Delivery readings ignore discovery work

Discovery options, moves, assignments and abandoned work SHALL NOT appear in or affect Timeline,
Planning, Flow, or Dashboard Initiatives, Needs attention, health and delivery rollups. Work map
SHALL show discovery contributors only through its single Discovery group, never in delivery
initiative nodes or counts. Dashboard Time in column SHALL show Discovery separately as its own
option counts and ages.

#### Scenario: A dated option

- **WHEN** an option in Explore has target and due dates
- **THEN** Timeline does not draw it or list it in the undated tray
- **AND** it affects no timeline counts

#### Scenario: Discovery moves before commitment

- **WHEN** an option moves through Ideas, Explore and Ready to commit
- **THEN** no Flow throughput, WIP, cycle time, lead time or flow efficiency reads those moves

#### Scenario: An assigned option

- **WHEN** a person is assigned only to a discovery option
- **THEN** Timeline, Planning, Flow and Dashboard delivery readings do not show that person or the option
- **AND** the Work map shows the person only under the Discovery group, never an initiative connection

#### Scenario: Abandoned before commitment

- **WHEN** an option is discarded in discovery
- **THEN** Planning records no delivery, Dashboard's Initiatives and Needs attention raise no signal and Flow counts no throughput

#### Scenario: Discovery shape on the team dashboard

- **WHEN** a team dashboard renders Time in column
- **THEN** Discovery options appear only in the Discovery group's counts, ages and summary
- **AND** the Initiatives table, Needs attention and health remain delivery-only
