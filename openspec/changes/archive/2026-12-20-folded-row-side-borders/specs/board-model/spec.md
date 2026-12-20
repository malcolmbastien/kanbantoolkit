## MODIFIED Requirements

### Requirement: A collapsed lane is a strip in its orientation

A collapsed column or subcolumn SHALL draw as a vertical strip with a rounded accent border. A
collapsed row sub-lane SHALL draw as a full-width horizontal band flush with its column's sides,
with all four accent borders, its count to the right of its name, and no bottom gap when the last
row folds. Its top corners are square; when it ends the column its bottom corners follow the
column's inner curve. Both hide their contents until expanded.

#### Scenario: Folding a row sub-lane

- **WHEN** a person collapses a row sub-lane of a rows split
- **THEN** it becomes a full-width horizontal band flush with its column's sides
- **AND** its count sits to the right of its name
- **AND** all four accent borders, its expand control and its name stay visible
- **AND** its cards are hidden until it is expanded

#### Scenario: Folding the last row

- **WHEN** the last row of a rows split is collapsed while a row above stays open
- **THEN** the open row takes the remaining height
- **AND** the folded band sits flush at the bottom of the column with no gap beneath it
- **AND** its bottom corners follow the column's inner curve instead of being cut off

#### Scenario: Folding a column

- **WHEN** a person collapses a top-level column or a subcolumn
- **THEN** it becomes a vertical strip with the same rounded accent styling, count and name

#### Scenario: Expanding a folded strip

- **WHEN** the person expands a folded row or column
- **THEN** its cards or child cells return
