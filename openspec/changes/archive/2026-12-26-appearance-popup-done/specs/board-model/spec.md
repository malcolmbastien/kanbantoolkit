## MODIFIED Requirements

### Requirement: A type's icon is picked from a popover, like its colour

A card type, initiative kind or tag SHALL edit colour and icon in one popup opened from a trigger showing its mark and a chevron. The popup SHALL offer the eighteen colour presets, **Default icon** (or **No icon** for a tag), every curated glyph, and **Done**. Choosing SHALL update at once and keep it open; Done, Escape, an outside press, or an outside scroll or resize closes it without closing Board settings, returning focus to the trigger. Wheel or scrollbar movement inside keeps it open.

#### Scenario: Picking a glyph

- **WHEN** a person opens the appearance trigger for a type and chooses a glyph
- **THEN** the popup stays open and the trigger shows that glyph

#### Scenario: Returning to the default

- **WHEN** a person opens the appearance trigger for a type or kind and chooses Default icon
- **THEN** the popup stays open and the trigger shows the category default glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the combined appearance popup open
- **THEN** the popup closes, the settings dialog stays open, and the trigger holds focus

#### Scenario: Finishing with Done

- **WHEN** a person presses Done in the combined appearance popup
- **THEN** the popup closes, the settings dialog stays open, and the trigger holds focus

#### Scenario: Scrolling inside the popup

- **WHEN** a person wheels over the popup or scrolls it inside in a short window
- **THEN** the popup stays open and scrolls internally only when the viewport is short
- **AND** at desktop heights its full colour and icon content fits without a scrollbar

#### Scenario: Colour and icon in one visit

- **WHEN** a person opens an initiative kind's appearance popup and chooses Rose and the Bug icon
- **THEN** the trigger updates colour and icon without closing the popup
- **AND** Escape closes it and returns focus to the trigger

#### Scenario: Settings and templates share the combined control

- **WHEN** a person edits or creates a card type, initiative kind or tag in Board settings, or edits kinds and creates types in a template editor
- **THEN** its mark trigger opens the same combined colour-and-icon popup
- **AND** no separate colour or icon trigger sits beside it

### Requirement: Edit layout edits a workflow's appearance from its mark

In **Edit layout** an editable flow's mark and name SHALL be one control opening a popup with Name, the eighteen colour presets, **Default icon**, every curated glyph, and **Done**. No separate rename, colour or icon control sits beside it. Colours and icons apply at once; Name commits on Enter or blur; Done, Escape, an outside press, or an outside scroll or resize closes it and returns focus. Wheel/scrollbar movement inside keeps it open. Fixed-name bands and the boundary use only their mark.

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

#### Scenario: Finishing with Done

- **WHEN** a person presses Done in the Cards control popup
- **THEN** the popup closes and focus returns to the control

#### Scenario: Scrolling inside the fitted popup

- **WHEN** a person wheels over the Cards popup, or scrolls it in a short window
- **THEN** the popup stays open
- **AND** at desktop heights its full Name, Colour and Icon content fits without a scrollbar

#### Scenario: The boundary stays fixed

- **WHEN** a person enters **Edit layout**
- **THEN** the boundary workflow's fixed mark is not an appearance trigger
