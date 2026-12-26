## MODIFIED Requirements

### Requirement: Edit layout edits a workflow's appearance from its mark

In **Edit layout** an editable board flow's mark and name SHALL be one control, opening one popup with a Name field, the eighteen colour presets and **Default icon** plus every curated glyph. No separate rename, colour or icon control SHALL sit beside it. Colours and icons apply at once; Name commits on Enter or blur; Escape, an outside press, scroll or resize closes the popup, returning focus on Escape. Fixed-name bands use only the mark trigger; the boundary workflow keeps its fixed mark.

#### Scenario: The mark is the one appearance trigger

- **WHEN** a person enters **Edit layout** on a board with editable flows
- **THEN** each flow's mark and name are one button that opens its appearance popup
- **AND** no separate rename, colour or icon control sits beside it

#### Scenario: Choosing both in one visit

- **WHEN** a person opens the Cards control and chooses Rose and the Bug icon
- **THEN** the mark updates its colour and icon in place
- **AND** the popup stays open until Escape closes it and returns focus to the control

#### Scenario: Editing the name in the same control

- **WHEN** a person opens the Initiatives workflow control, fills Name with Outcomes and presses Enter
- **THEN** the heading reads Outcomes while the popup stays open
- **AND** Escape closes it and returns focus to the control

#### Scenario: A fixed-name band

- **WHEN** a person enters **Edit layout** on a program board or linked band
- **THEN** pressing the mark opens colour and icon choices with no Name field

#### Scenario: The boundary stays fixed

- **WHEN** a person enters **Edit layout**
- **THEN** the boundary workflow's fixed mark is not an appearance trigger

### Requirement: Edit layout makes a workflow's mark and name visibly editable

In **Edit layout** an editable board flow's mark and name SHALL form one control showing a persistent edit affordance — a single dashed indigo outline, a soft tint and one pencil cue — without waiting for hover. Hover or focus SHALL deepen the outline and tint. Read mode, fixed-name bands and the boundary workflow SHALL show no edit affordance or pencil cue.

#### Scenario: The cues are visible at rest

- **WHEN** a person enters **Edit layout** on a board with editable flows
- **THEN** each flow's mark and name sit inside one dashed indigo outlined control with a soft tint and pencil cue before any hover
- **AND** pressing it opens the name, colour and icon popup

#### Scenario: Hover and focus deepen the cue

- **WHEN** a person hovers or focuses a workflow's editable control in Edit layout
- **THEN** its outline and tint deepen while the pencil cue stays visible

#### Scenario: No cues outside Edit layout

- **WHEN** a person saves or cancels Edit layout
- **THEN** workflow marks and names show no edit outlines or pencil cues
- **AND** fixed-name bands and the boundary workflow show no edit control or trigger

### Requirement: A team board may name its initiatives flow

On a team board, **Edit layout** SHALL let a person rename the initiatives flow in the header's
single name/colour/icon control, like a cards flow. The name SHALL be saved with the board design, survive a reload and label the
initiatives band and its controls. A program or portfolio board SHALL keep the standard heading
and SHALL NOT offer the rename control. Renaming SHALL NOT change the four typed sections, the
cells, placements, rollups or history; an empty name SHALL be refused.

#### Scenario: Naming the initiatives flow

- **WHEN** a person on a team board opens **Edit layout**, changes the header control's Name from
  **Initiatives workflow** to **Outcomes** and saves
- **THEN** the band reads **Outcomes** after saving and after a reload
- **AND** its four typed sections and the initiatives in them are unchanged

#### Scenario: Leaving edit mode

- **WHEN** a person has left **Edit layout**
- **THEN** the initiatives flow's name is plain heading text, not an edit control

#### Scenario: A coordination board

- **WHEN** a person opens a program board's initiatives flow
- **THEN** it keeps the standard **Initiatives workflow** heading and offers no rename control
