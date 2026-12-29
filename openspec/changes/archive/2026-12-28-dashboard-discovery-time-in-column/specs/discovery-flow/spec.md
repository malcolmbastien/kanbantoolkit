# discovery-flow Specification

## MODIFIED Requirements

### Requirement: Delivery readings ignore discovery work

Discovery options, discovery moves, discovery assignments and abandoned discovery work SHALL NOT appear in, be counted by or affect any delivery-only reading: Timeline, Planning, Flow, Work map, or the Dashboard's Initiatives, Needs attention, health and delivery rollups. The Dashboard's Time in column SHALL show the Discovery flow separately as its own option counts and ages, without treating them as delivery work.

#### Scenario: A dated option

- **WHEN** an option in Explore has target and due dates
- **THEN** Timeline does not draw it or list it in the undated tray
- **AND** it affects no timeline counts

#### Scenario: Discovery moves before commitment

- **WHEN** an option moves through Ideas, Explore and Ready to commit
- **THEN** no Flow throughput, WIP, cycle time, lead time or flow efficiency reads those moves

#### Scenario: An assigned option

- **WHEN** a person is assigned only to a discovery option
- **THEN** Work map does not show that person or the option

#### Scenario: Abandoned before commitment

- **WHEN** an option is discarded in discovery
- **THEN** Planning records no delivery, Dashboard's Initiatives and Needs attention raise no signal and Flow counts no throughput

#### Scenario: Discovery shape on the team dashboard

- **WHEN** a team dashboard renders Time in column
- **THEN** Discovery options appear only in the Discovery group's counts, ages and summary
- **AND** the Initiatives table, Needs attention and health remain delivery-only
