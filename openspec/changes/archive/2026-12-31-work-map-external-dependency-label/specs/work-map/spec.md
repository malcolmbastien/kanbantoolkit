## ADDED Requirements

### Requirement: Work map legend names external dependencies

The team Work map SHALL label its rose/red cross-team dependency legend entry **External
dependency**, and its summary count SHALL read **external dependency** or **external
dependencies**. It SHALL NOT call these items external blockers.

#### Scenario: Reading the team Work map legend

- **WHEN** a team Work map has one or more cross-team dependencies
- **THEN** the legend names the rose/red entry External dependency
- **AND** the summary count names external dependencies
- **AND** the word blocker is not used for that legend entry
