## ADDED Requirements

### Requirement: A collapsed lane is a strip in its orientation

A collapsed column or subcolumn SHALL draw as a vertical strip, and a collapsed row sub-lane SHALL
draw as a horizontal strip across its column. Both SHALL wear the same rounded border, stage or WIP
accent tint, expand control, count pill and name, and SHALL hide their cards or child cells until
expanded.

#### Scenario: Folding a row sub-lane

- **WHEN** a person collapses a row sub-lane of a rows split
- **THEN** it becomes a horizontal strip spanning its column
- **AND** it keeps its rounded accent border, count, name and expand control
- **AND** its cards are hidden until it is expanded

#### Scenario: Folding a column

- **WHEN** a person collapses a top-level column or a subcolumn
- **THEN** it becomes a vertical strip with the same rounded accent styling, count and name

#### Scenario: Expanding a folded strip

- **WHEN** the person expands a folded row or column
- **THEN** its cards or child cells return
