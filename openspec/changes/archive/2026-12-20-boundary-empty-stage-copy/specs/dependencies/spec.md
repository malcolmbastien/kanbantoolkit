## ADDED Requirements

### Requirement: Empty dependency stages draw no placeholder copy

An external dependencies stage with nothing waiting in it SHALL stay visually empty below its
header, without a placeholder sentence.

#### Scenario: An empty external dependencies stage

- **WHEN** a dependency stage holds no matching external work
- **THEN** its column body draws no text
- **AND** the column and its header count remain visible
