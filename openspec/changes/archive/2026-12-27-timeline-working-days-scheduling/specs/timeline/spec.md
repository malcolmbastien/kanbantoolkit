## ADDED Requirements

### Requirement: Scheduling can exclude weekends

The timeline SHALL offer an **Exclude weekends from scheduling** option (`tlweekdays`, saved in
timeline views). When enabled, the critical-path pass and dependency cascade SHALL use working-day
arithmetic: weekends are skipped for durations, next-day wait boundaries, float and cascade
shifts, and a weekend start normalizes to the next working day. The option SHALL NOT change stored
dates or hide the calendar's weekend columns.

#### Scenario: Friday finish, Monday start

- **WHEN** weekends are excluded and a blocker finishes on Friday before a dependent starts Monday
- **THEN** the dependency is tight with no weekend push

#### Scenario: Cascade past a weekend

- **WHEN** a moved blocker finishes before a weekend with an unstarted dependent on Friday
- **THEN** the dependent shifts to Monday in the atomic cascade batch
