## Purpose

Lets a Program board's timeline show the plan for the work below its top-level initiatives.

## ADDED Requirements

### Requirement: The axis spans the work, not blank calendar edges

When the timeline has dated work, its axis SHALL begin on the earliest dated item and end on the latest. The first and last month bands SHALL cover only the days inside that span, so a month header and its day columns still agree. An empty timeline SHALL keep its current-month axis.

#### Scenario: The first work starts mid-month

- **WHEN** the earliest dated item starts on 25 September
- **THEN** the axis begins on 25 September
- **AND** no blank days before it are drawn

#### Scenario: The last work ends mid-month

- **WHEN** the latest dated item ends on 30 April
- **THEN** the axis ends on 30 April
- **AND** the April band covers only its days inside the axis

#### Scenario: There is no dated work

- **WHEN** a board has no dated items
- **THEN** its axis remains the current month, so the empty chart still has a scale

### Requirement: An edge milestone keeps its label inside the grid

A milestone near the end of the axis SHALL label itself to the left of its marker, so its name and people stay inside the month grid that explains the date.

#### Scenario: A milestone on the final day

- **WHEN** a milestone marks the last day of the axis
- **THEN** its label is drawn to the left of the marker
- **AND** the label remains inside the axis
