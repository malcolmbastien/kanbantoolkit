## MODIFIED Requirements

### Requirement: The drawer warns when a promise undercuts its plan

When an item's due date falls before its plan — its planned finish, or its only target date if
there is no end — its drawer SHALL list **Due before target** naming both dates; an initiative's
Health column SHALL carry it. Its reason SHALL name the planned start when the promise precedes
both dates, otherwise the date it precedes. A due date on or after the target, no target date, and
finished or archived work carry no warning. It changes no date, status, rollup or section and
blocks no move.

#### Scenario: A card promised before its planned start

- **WHEN** a card is due on 1 November and its target window runs from 5 November to 10 November
- **THEN** its drawer lists **Due before target** among its warnings
- **AND** the warning names its due date and planned start

#### Scenario: A card promised before its planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its warnings
- **AND** the warning names its due date and planned finish

#### Scenario: An initiative promised before its planned start

- **WHEN** an initiative is due on 1 November and its target window runs from 5 November to 10 November
- **THEN** its drawer lists **Due before target** among its own warnings
- **AND** the warning names its due date and planned start

#### Scenario: An initiative promised before its planned finish

- **WHEN** an initiative is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its own warnings, beside any health findings about the work below
- **AND** the dashboard's Health column lists **Due before target**

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its drawer does not list **Due before target**

#### Scenario: There is no target date

- **WHEN** an item has a due date and no target date
- **THEN** its drawer does not list **Due before target**, and no reading is invented
