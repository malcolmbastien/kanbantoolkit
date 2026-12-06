## Purpose

Lets a Program board's timeline show the plan for the work below its top-level initiatives.

## ADDED Requirements

### Requirement: A due date before the target is called out

When an item has a due date and a target date, and the due date falls before the target end — or before the only target date when there is no end — the timeline SHALL give its due marker the warning treatment and the frozen row SHALL say **due before target**. A due date on or after the target end SHALL keep the ordinary due treatment. A due-only item SHALL keep the ordinary due treatment. This reading SHALL NOT change the due date, target window, status, rollup or section.

#### Scenario: The promise is before the planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its due marker carries the warning treatment
- **AND** its frozen row says **due before target**

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its due marker keeps the ordinary treatment
- **AND** the row does not say **due before target**

#### Scenario: There is no target date

- **WHEN** a card has a due date and no target date
- **THEN** its due marker keeps the ordinary treatment
- **AND** no **due before target** reading is invented
