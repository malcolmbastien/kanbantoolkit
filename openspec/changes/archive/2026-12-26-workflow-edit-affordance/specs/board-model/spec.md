## ADDED Requirements

### Requirement: Edit layout makes a workflow's mark and name visibly editable

In **Edit layout** a board flow's header mark and name SHALL each show a persistent edit affordance — a dashed indigo outline, a soft tint and a small pencil cue — without waiting for hover. Hover or focus SHALL deepen the outline and tint. Read mode and the boundary workflow SHALL show no edit affordance or pencil cue.

#### Scenario: The cues are visible at rest

- **WHEN** a person enters **Edit layout** on a board with flows
- **THEN** each board flow's mark button and name control show a dashed indigo outline, soft tint and pencil cue before any hover
- **AND** pressing the mark opens the appearance popup and pressing the name opens its rename field

#### Scenario: Hover and focus deepen the cue

- **WHEN** a person hovers or focuses a workflow's editable mark or name in Edit layout
- **THEN** its outline and tint deepen while the pencil cue stays visible

#### Scenario: No cues outside Edit layout

- **WHEN** a person saves or cancels Edit layout
- **THEN** workflow marks and names show no edit outlines or pencil cues
- **AND** the boundary workflow's fixed mark keeps no cue and no trigger
