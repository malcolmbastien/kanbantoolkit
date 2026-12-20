## MODIFIED Requirements

### Requirement: A collapsed lane is a strip in its orientation

A collapsed column or subcolumn SHALL draw as a vertical strip inset from its parent with a rounded
accent border. A collapsed row sub-lane SHALL draw the same strip horizontally: inset from its
column, with all four borders, rounded corners and its count to the right of its name. Both wear
the stage or WIP accent tint, expand control and name, hide contents until expanded, and the last
open row absorbs leftover height so a folded last row keeps the same inset at the bottom.

#### Scenario: Folding a row sub-lane

- **WHEN** a person collapses a row sub-lane of a rows split
- **THEN** it becomes a horizontal strip inset from its column with rounded corners and all four borders
- **AND** its count sits to the right of its name
- **AND** its expand control and name stay visible, and its cards are hidden until it is expanded

#### Scenario: Folding the last row

- **WHEN** the last row of a rows split is collapsed while a row above stays open
- **THEN** the open row takes the remaining height
- **AND** the folded strip sits at the bottom with the same inset as a folded column

#### Scenario: Folding a column

- **WHEN** a person collapses a top-level column or a subcolumn
- **THEN** it becomes a vertical strip inset from its parent with the same rounded accent styling, count and name

#### Scenario: Expanding a folded strip

- **WHEN** the person expands a folded row or column
- **THEN** its cards or child cells return
