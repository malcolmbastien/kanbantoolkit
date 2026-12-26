## MODIFIED Requirements

### Requirement: A type's icon is picked from a popover, like its colour

The icon choice for a card type or initiative kind SHALL sit behind a trigger showing its custom glyph or category default, opening a panel that offers **Default icon** and each curated glyph. Tag pickers offer **No icon** and each curated glyph; flow pickers offer **Default icon** and each curated glyph. Choosing SHALL close the panel. A press outside it, or Escape, SHALL close it without closing Board settings, and focus SHALL return to the trigger.

#### Scenario: Picking a glyph

- **WHEN** a person opens the icon trigger for a type and chooses a glyph
- **THEN** the panel closes and the trigger shows that glyph

#### Scenario: Returning to the default

- **WHEN** a person opens the icon trigger for a type or kind and chooses Default icon
- **THEN** the panel closes and the trigger shows the category default glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the icon panel open
- **THEN** the panel closes, the settings dialog stays open, and the trigger holds focus

### Requirement: A workflow carries a colour and optional icon

Every board flow SHALL have a mark colour and MAY carry one curated icon, with colour and icon pickers beside its name in **Edit layout**. Choosing SHALL update the mark and save with the design without changing its name, columns, placements, rollups, WIP, filters or metrics. Without a custom icon a cards flow SHALL draw the default Card check-square glyph and an initiatives flow the default Goal target glyph, in its colour; unknown values fall back. No workflow header SHALL draw a dot.

#### Scenario: Choosing a workflow mark

- **WHEN** a person in **Edit layout** chooses Rose and the Bug icon for a workflow and saves
- **THEN** the workflow header shows the bug in rose, before and after a reload
- **AND** the workflow's columns and work are unchanged

#### Scenario: No icon

- **WHEN** a workflow carries no custom icon
- **THEN** a cards flow's header draws the Card check-square glyph in its mark colour
- **AND** an initiatives flow's header draws the Goal target glyph in its mark colour

#### Scenario: Returning to the default mark

- **WHEN** a person chooses Default icon for a workflow
- **THEN** its header returns to the kind's default glyph in its mark colour

### Requirement: The external-dependencies workflow carries a fixed dependency mark

The **Dependencies from other boards** workflow header SHALL show a fixed chain-link mark in amber
instead of a customizable board flow's coloured icon. The mark SHALL NOT be customizable:
no colour or icon picker SHALL be offered for this workflow, in or out of **Edit layout**, and its
mark SHALL NOT be read from a workspace flow. It SHALL change no placement, count, filter, rollup or
metric.

#### Scenario: A fixed dependency mark

- **WHEN** a board renders the **Dependencies from other boards** workflow
- **THEN** its header shows a chain-link glyph rather than a board flow's icon
- **AND** the glyph carries no board-flow colour or curated icon setting

#### Scenario: Not customizable in Edit layout

- **WHEN** a person enters **Edit layout**
- **THEN** board flow headers offer colour and icon pickers
- **AND** the boundary header offers no colour or icon picker and keeps its fixed mark
