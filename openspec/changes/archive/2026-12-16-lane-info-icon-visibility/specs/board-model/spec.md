## ADDED Requirements

### Requirement: The lane info glyph is easy to spot

Every lane's info control SHALL draw a 15px glyph with a 2.25 stroke while keeping at least a
24px hit target. On an over-limit header the glyph SHALL be full white against the solid rose
ground. It SHALL SHOW the lane policy and exit criteria tooltip and SHALL NOT change any count,
status, rollup or WIP behavior.

#### Scenario: An over-limit lane

- **WHEN** a lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An ordinary lane

- **WHEN** any lane header shows its info control
- **THEN** the glyph is 15px with the same 2.25 stroke
