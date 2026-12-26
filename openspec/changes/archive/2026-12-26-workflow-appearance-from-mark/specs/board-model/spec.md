## MODIFIED Requirements

### Requirement: A type's icon is picked from a popover, like its colour

The icon choice for a card type or initiative kind SHALL sit behind a trigger showing its custom glyph or category default, opening a panel that offers **Default icon** and each curated glyph. Tag pickers offer **No icon** and each curated glyph; workflow icon choices live in their combined appearance popup. Choosing SHALL close the panel. A press outside it, or Escape, SHALL close it without closing Board settings, and focus SHALL return to the trigger.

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

Every board flow SHALL have a mark colour and MAY carry one curated icon, editable in **Edit layout**. Choosing SHALL update the mark and save with the design without changing its name, columns, placements, rollups, WIP, filters or metrics. Without a custom icon a cards flow SHALL draw the default Card check-square glyph and an initiatives flow the default Launch rocket glyph, in its colour; unknown values fall back. No workflow header SHALL draw a dot.

#### Scenario: Choosing a workflow mark

- **WHEN** a person in **Edit layout** opens the workflow mark's appearance popup, chooses Rose and the Bug icon, and saves
- **THEN** the workflow header shows the bug in rose, before and after a reload
- **AND** the workflow's columns and work are unchanged

#### Scenario: No icon

- **WHEN** a workflow carries no custom icon
- **THEN** a cards flow's header draws the Card check-square glyph in its mark colour
- **AND** an initiatives flow's header draws the Launch rocket glyph in its mark colour

#### Scenario: Returning to the default mark

- **WHEN** a person chooses Default icon for a workflow
- **THEN** its header returns to the kind's default glyph in its mark colour

### Requirement: Vocabulary colours choose from the named preset palette

Workflow marks, card types, initiative kinds and tags SHALL choose their colour from one shared
picker of eighteen named presets: Sky, Violet, Rose, Amber, Emerald, Slate, Indigo, Teal, Pink,
Lime, Orange, Cyan, Red, Yellow, Green, Blue, Purple and Fuchsia. Each swatch SHALL carry its
name for assistive technology. A new entry SHALL start from the first preset the vocabulary is not
using. Choosing a preset SHALL change only that mark or label colour.

#### Scenario: A workflow header picks a new preset

- **WHEN** a person opens a workflow mark's combined appearance popup in Edit layout
- **THEN** its colour section offers all eighteen named swatches, including Red, Blue and Purple
- **AND** choosing Blue updates the workflow mark and saves with the design

#### Scenario: Card types, kinds and tags share the picker

- **WHEN** a person opens a colour picker for a card type, an initiative kind or a tag
- **THEN** the same eighteen named swatches are offered
- **AND** the chosen colour applies where that vocabulary entry is read

#### Scenario: A new entry starts from an unused preset

- **WHEN** the vocabulary uses some presets and a new type or kind is started
- **THEN** its opening colour is the first unused preset, or a fresh hue once all eighteen are used

### Requirement: The external-dependencies workflow carries a fixed dependency mark

The **Dependencies from other boards** workflow header SHALL show a fixed chain-link mark in amber
instead of a customizable board flow's coloured icon. The mark SHALL NOT be customizable:
no appearance trigger SHALL be offered for this workflow, in or out of **Edit layout**, and its
mark SHALL NOT be read from a workspace flow. It SHALL change no placement, count, filter, rollup or
metric.

#### Scenario: A fixed dependency mark

- **WHEN** a board renders the **Dependencies from other boards** workflow
- **THEN** its header shows a chain-link glyph rather than a board flow's icon
- **AND** the glyph carries no board-flow colour or curated icon setting

#### Scenario: Not customizable in Edit layout

- **WHEN** a person enters **Edit layout**
- **THEN** board flow headers open appearance from their own mark
- **AND** the boundary header offers no appearance trigger and keeps its fixed mark

## ADDED Requirements

### Requirement: Edit layout edits a workflow's appearance from its mark

In **Edit layout** a board flow's existing header mark SHALL be its appearance control, opening one combined popup of the eighteen named colour presets and **Default icon** plus every curated glyph. No separate colour or icon control SHALL sit beside the title. Choosing SHALL update the mark at once and keep the popup open; Escape, an outside press, scroll or resize SHALL close it, returning focus on Escape. The boundary workflow keeps its fixed mark and offers no trigger.

#### Scenario: The mark is the one appearance trigger

- **WHEN** a person enters **Edit layout** on a board with flows
- **THEN** each board flow's existing mark is the button that opens its appearance popup
- **AND** no separate colour or icon control sits beside its title

#### Scenario: Choosing both in one visit

- **WHEN** a person opens the Cards appearance popup and chooses Rose and the Bug icon
- **THEN** the mark updates its colour and icon in place
- **AND** the popup stays open until Escape closes it and returns focus to the mark

#### Scenario: The boundary stays fixed

- **WHEN** a person enters **Edit layout**
- **THEN** the boundary workflow's fixed mark is not an appearance trigger
