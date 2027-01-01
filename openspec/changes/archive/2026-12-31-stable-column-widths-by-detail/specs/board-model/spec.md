## MODIFIED Requirements

### Requirement: Columns share the row by side-by-side leaf width

At Compact, Summary and Full, a top-level column's share SHALL count only leaf columns side by
side: a columns split sums its parts, a rows split takes its widest row. Compact, Summary and Full
SHALL share one 280 px leaf floor so detail changes never reflow columns; Mini keeps 112 px. A
nested split SHALL share by its own side-by-side leaves, gaps and border, without clipping.
Columns fill 100% of the board when floors fit; otherwise the flow scrolls sideways.

#### Scenario: In Progress split into rows

- **WHEN** In Progress holds a three-column Dev row above a two-column Test row on a wide window
- **THEN** In Progress takes three leaf shares of the row, not five
- **AND** the columns fill the window instead of overflowing it
- **AND** In Progress is about three Backlog widths, not five

#### Scenario: Full cards keep their reading width

- **WHEN** a board is drawn at Full on a window too narrow for every leaf's floor
- **THEN** every leaf column keeps at least its 280 px shared floor
- **AND** Compact and Summary keep the same 280 px floor

#### Scenario: Changing detail keeps column widths

- **WHEN** a person switches a board between Full, Summary and Compact
- **THEN** the cards and initiatives columns keep their widths
- **AND** Mini keeps its smaller tile floor

#### Scenario: A nested split inside a column

- **WHEN** a top-level column is split into cells and one of those cells is itself split into two
- **THEN** the parent cell takes the shares its child leaves need, gaps included
- **AND** both child columns render fully inside the parent column instead of being clipped

#### Scenario: A split into columns

- **WHEN** In Progress is split directly into two side-by-side cells
- **THEN** In Progress takes two leaf shares of the row

#### Scenario: A narrow window below the floors

- **WHEN** the window is narrower than the summed leaf floors
- **THEN** every leaf column keeps its detail floor
- **AND** the flow scrolls sideways rather than squishing the columns
