## ADDED Requirements

### Requirement: Columns share the row by side-by-side leaf width

At Compact, Summary and Full detail, a top-level column's share of the row SHALL count only the
leaf columns that sit side by side in it: a split into columns SHALL sum its parts, and a split
into rows SHALL take its widest row rather than the sum of its rows. Each leaf column SHALL keep a
200 px floor, and the columns SHALL fill 100% of the board width whenever those floors fit the
window; the flow SHALL scroll sideways only when they cannot.

#### Scenario: In Progress split into rows

- **WHEN** In Progress holds a three-column Dev row above a two-column Test row on a wide window
- **THEN** In Progress takes three leaf shares of the row, not five
- **AND** the columns fill the window instead of overflowing it
- **AND** In Progress is about three Backlog widths, not five

#### Scenario: A narrow window below the floors

- **WHEN** the window is narrower than the summed leaf floors
- **THEN** every leaf column keeps its 200 px floor
- **AND** the flow scrolls sideways rather than squishing the columns

#### Scenario: A split into columns

- **WHEN** In Progress is split directly into two side-by-side cells
- **THEN** In Progress takes two leaf shares of the row
