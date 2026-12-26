## MODIFIED Requirements

### Requirement: The lane info glyph is easy to spot

Every lane's info control SHALL draw a 15px glyph with a 2.25 stroke and at least a 24px hit target. It SHALL take its column stage's offset ink — slate for Backlog, blue for Not Started, violet for In Progress and emerald for Done — including nested cells in that stage; an over-limit header SHALL show it full white, and a collapsed header uses slate. It SHALL show the lane's own policy and exit criteria without changing counts, status, rollup or WIP.

#### Scenario: An over-limit lane

- **WHEN** a lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An ordinary lane

- **WHEN** any lane header shows its info control
- **THEN** the glyph is 15px with the same 2.25 stroke

#### Scenario: A stage-tinted lane

- **WHEN** info controls appear on Backlog, Not Started, In Progress and Done columns
- **THEN** each icon takes its stage's offset ink — slate, blue, violet and emerald
- **AND** a nested cell in a stage uses the same offset ink as its stage
