## MODIFIED Requirements

### Requirement: The drawer warns when a promise undercuts its plan

When an item's due date falls before its target end — or before its only target date when there is no end — its side drawer SHALL list a **Due before target** warning naming both dates, for cards and initiatives alike. For an initiative, the dashboard's **Health** column SHALL carry the same warning. A due date on or after that target date, an item with no target date, and finished or archived work carry no such warning. It SHALL NOT change any date, status, rollup or section, or block a move.

#### Scenario: A card promised before its planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its warnings
- **AND** the warning names both dates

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
