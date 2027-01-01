## ADDED Requirements

### Requirement: Cards in flight is a compact oldest-in-stage list

The Work in progress section SHALL present open delivery cards as a compact list ordered oldest in
stage first, showing type mark, title, stage, blocked marker, age in stage, age since commitment
and whether the card is past or approaching that stage's historical p85. It SHALL show five cards
initially and a control to reveal all in-flight cards.

#### Scenario: Reading the in-flight list

- **WHEN** a person opens the Work in progress section
- **THEN** the list shows the oldest cards in stage first with stage and p85 context
- **AND** choosing **View all** reveals the remaining in-flight cards

### Requirement: WIP and age is a weekly chart with a summary

**WIP and age** SHALL plot one weekly column per week in the window, stacked into four age bands
since commitment, with a summary of current in-flight count, average age and cards older than seven
days, an average-WIP line, legend and folded table containing every week.

#### Scenario: Reading WIP over time

- **WHEN** a person reads WIP and age over any window
- **THEN** each column is a week with the four age bands
- **AND** the folded table matches the window's weeks
