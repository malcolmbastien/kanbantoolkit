## ADDED Requirements

### Requirement: A checklist point may name a person, a day and a time

A checklist point SHALL optionally carry the person it is for, the day it is due and the time it was
ticked. A point SHALL remain part of its card: it has no placement, never counts as WIP and never
affects a rollup. A due day that is not a calendar-formatted day (`YYYY-MM-DD`) SHALL NOT be stored.

#### Scenario: A point is handed to someone

- **WHEN** a person sets an assignee and a due day on a checklist point
- **THEN** the card keeps both after it is saved and read back
- **AND** the drawer shows the person's initials and the day beside the point

#### Scenario: A point is ticked and unticked

- **WHEN** a person ticks a point
- **THEN** the point records the time it was ticked
- **AND** unticking it removes that time

#### Scenario: A due day that is not a day

- **WHEN** a card is written with a point whose due day is `morgen`
- **THEN** the point is stored without a due day
