## ADDED Requirements

### Requirement: Work map reads delivery work only

The Work map SHALL derive its nodes, connections and inspector only from live delivery work on the board. Discovery options and their assignees SHALL NOT appear as nodes, people, work rows or direct connections, and abandoning a discovery option SHALL NOT change the Work map.

#### Scenario: A person assigned only to discovery

- **WHEN** a person is assigned to an option in Explore and to no delivery work on the board
- **THEN** Work map does not show that person or the option

#### Scenario: A discovery option below an initiative

- **WHEN** an item placed in a discovery flow sits in decomposition below an initiative
- **THEN** the Work map omits it and its assignees

#### Scenario: Discarded discovery option

- **WHEN** an option is discarded from discovery
- **THEN** the Work map's nodes, connections and list are unchanged
