## MODIFIED Requirements

### Requirement: Columns share the row by side-by-side leaf width

At every detail level, a top-level column's share SHALL count only leaf columns side by side in
it: a columns split sums its parts and a rows split takes its widest row. Every leaf SHALL keep
its level's floor — Mini 112 px, Compact 200 px, Summary 240 px, Full 280 px. A nested split SHALL
share by its own side-by-side leaves, gaps and border included, without clipping. Columns SHALL
fill 100% of the board when their floors fit; otherwise the flow scrolls sideways.

#### Scenario: In Progress split into rows

- **WHEN** In Progress holds a three-column Dev row above a two-column Test row on a wide window
- **THEN** In Progress takes three leaf shares of the row, not five
- **AND** the columns fill the window instead of overflowing it
- **AND** In Progress is about three Backlog widths, not five

#### Scenario: Full cards keep their reading width

- **WHEN** a board is drawn at Full on a window too narrow for every leaf's floor
- **THEN** every leaf column keeps at least its 280 px Full floor
- **AND** Compact, Summary and Mini keep their own smaller floors

#### Scenario: A nested split inside a column

- **WHEN** a top-level column is split into cells and one of those cells is itself split into two
- **THEN** the parent cell takes the shares its child leaves need, gaps included
- **AND** both child columns render fully inside the parent column instead of being clipped

#### Scenario: A split into columns

- **WHEN** In Progress is split directly into two side-by-side cells
- **THEN** In Progress takes two leaf shares of the row

#### Scenario: A narrow window below the floors

- **WHEN** the window is narrower than the summed leaf floors
- **THEN** every leaf column keeps its detail level's minimum
- **AND** the flow scrolls sideways rather than squishing the columns
