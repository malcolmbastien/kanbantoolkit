## REMOVED Requirements

### Requirement: Mini columns on a wide window take only the width their headers need

**Reason**: Mini columns now share the board width equally so stages align across flows.

**Migration**: See **Mini columns share the window width evenly** below.

## ADDED Requirements

### Requirement: Mini columns share the window width evenly

At Mini detail on a wide window, the four top-level stage columns of every flow — cards flows,
initiatives flow and dependency workflow — SHALL divide the board width equally, so their left
edges line up across flows. Each SHALL keep its full header name, count and controls and at least
the 112 px Mini leaf floor, with Mini tiles wrapping inside. A long header SHALL widen its column
and the flow SHALL scroll sideways rather than clipping it.

#### Scenario: A wide window at Mini

- **WHEN** a person switches a board to Mini on a wide window
- **THEN** the four stage columns in every workflow share equal widths and left edges
- **AND** every column name is shown in full
- **AND** the tiles wrap inside their column

#### Scenario: A long column name at Mini

- **WHEN** a column's name is longer than its equal share
- **THEN** that column widens to show the whole name
- **AND** the flow scrolls sideways instead of clipping the name

#### Scenario: Mini on a handheld screen

- **WHEN** a person switches to Mini on a handheld screen
- **THEN** the flow's columns still show side by side at a shared overview width

## MODIFIED Requirements

### Requirement: Columns share the row by side-by-side leaf width

At Compact, Summary and Full detail, a top-level column's share SHALL count only leaf columns side
by side in it: a columns split sums its parts and a rows split takes its widest row. Every leaf
SHALL keep its level's floor — Compact 200 px, Summary 240 px, Full 280 px. A nested split SHALL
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
- **AND** Compact and Summary keep their own smaller floors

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
