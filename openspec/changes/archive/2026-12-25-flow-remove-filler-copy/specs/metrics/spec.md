## ADDED Requirements

### Requirement: Flow omits filler provenance and summary copy

The Flow view SHALL show only its readings, controls and chart marks for context: it SHALL NOT
print a header provenance or history-coverage line, an "as of now" note, a faint-week footnote under
Cycle time by week, or a "Net flow over the window" summary line under Flow stability.

#### Scenario: Header and controls copy

- **WHEN** a person opens the Flow view
- **THEN** no "Read from the cards' own moves", "Moves recorded since", move-history coverage or
  "In flight and delivered are as of now" copy appears
- **AND** the Export CSV and Definitions controls remain

#### Scenario: Chart copy

- **WHEN** Cycle time by week and Flow stability render
- **THEN** no faint-week footnote or "Net flow over the window" summary line appears
- **AND** the weekly cycle boxes, stability bars and weeks-with-movement reading remain
