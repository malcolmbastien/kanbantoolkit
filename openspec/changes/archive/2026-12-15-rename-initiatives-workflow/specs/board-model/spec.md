## ADDED Requirements

### Requirement: A team board may name its initiatives flow

On a team board, **Edit layout** SHALL let a person rename the initiatives flow in its header,
like a cards flow. The name SHALL be saved with the board design, survive a reload and label the
initiatives band and its controls. A program or portfolio board SHALL keep the standard heading
and SHALL NOT offer the rename control. Renaming SHALL NOT change the four typed sections, the
cells, placements, rollups or history; an empty name SHALL be refused.

#### Scenario: Naming the initiatives flow

- **WHEN** a person on a team board opens **Edit layout**, renames **Initiatives workflow** to
  **Outcomes** and saves
- **THEN** the band reads **Outcomes** after saving and after a reload
- **AND** its four typed sections and the initiatives in them are unchanged

#### Scenario: Leaving edit mode

- **WHEN** a person has left **Edit layout**
- **THEN** the initiatives flow's name is a heading, not a rename control

#### Scenario: A coordination board

- **WHEN** a person opens a program board's initiatives flow
- **THEN** it keeps the standard **Initiatives workflow** heading and offers no rename control
