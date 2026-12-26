## MODIFIED Requirements

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label, a colour and MAY carry one icon from the curated set. When set, the icon SHALL stand beside the type's name in menus and the header strip's icon tone on a card face. When absent or unknown, a card type SHALL draw the default Card check-square glyph and the reserved Initiative type the default Launch rocket glyph, both in its colour. The icon SHALL affect only display, never columns, status, rollup, WIP, filters or metrics. None SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG** in the strip's icon tone
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** the built-in None type is shown
- **THEN** it draws no icon or colour dot

#### Scenario: A non-None card type without a custom icon

- **WHEN** a non-None card type carries no custom icon or an unknown one
- **THEN** its header strip, Compact accent and menu row show the Card check-square glyph in its colour
- **AND** no colour dot is drawn beside it

#### Scenario: The reserved Initiative type

- **WHEN** the Initiative work type carries no custom icon
- **THEN** its mark is the Launch rocket glyph in its colour

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** its combined appearance trigger opens the colour presets and Default icon plus every curated glyph
- **AND** choosing an icon or Default icon updates the row at once

### Requirement: A type's icon is picked from a popover, like its colour

The appearance of a card type, initiative kind or tag SHALL edit colour and icon in one combined popup opened from a trigger showing its current mark in its colour and a chevron. The popup SHALL offer the eighteen colour presets and **Default icon** (or **No icon** for a tag) plus every curated glyph. Choosing SHALL update the entry at once and keep the popup open; Escape, an outside press, scroll or resize SHALL close it without closing Board settings, and return focus on Escape.

#### Scenario: Picking a glyph

- **WHEN** a person opens the appearance trigger for a type and chooses a glyph
- **THEN** the popup stays open and the trigger shows that glyph

#### Scenario: Returning to the default

- **WHEN** a person opens the appearance trigger for a type or kind and chooses Default icon
- **THEN** the popup stays open and the trigger shows the category default glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the combined appearance popup open
- **THEN** the popup closes, the settings dialog stays open, and the trigger holds focus

#### Scenario: Colour and icon in one visit

- **WHEN** a person opens an initiative kind's appearance popup and chooses Rose and the Bug icon
- **THEN** the trigger updates colour and icon without closing the popup
- **AND** Escape closes it and returns focus to the trigger

#### Scenario: Settings and templates share the combined control

- **WHEN** a person edits or creates a card type, initiative kind or tag in Board settings, or edits kinds and creates types in a template editor
- **THEN** its mark trigger opens the same combined colour-and-icon popup
- **AND** no separate colour or icon trigger sits beside it

### Requirement: A tag may carry an icon beside its name

A tag SHALL be a name and a colour, and MAY carry one icon from the curated set. When set, it SHALL stand beside the tag's name in the tag's colour wherever the tag is read beside its colour; when absent or unknown, nothing SHALL be drawn in its place. It SHALL NOT affect filtering, status, rollup or metrics.

#### Scenario: A shield beside security

- **WHEN** the *security* tag carries the shield icon
- **THEN** a card wearing it shows the shield beside **security** in the tag's colour
- **AND** the tag picker offers it with the same shield beside its name

#### Scenario: No icon, the reading as before

- **WHEN** a tag carries no icon
- **THEN** its chips, picker rows and filter rows read exactly as they did before

#### Scenario: The icon is chosen where tags are

- **WHEN** a person opens a tag's combined appearance trigger in Board settings, on the Tags tab
- **THEN** the popup offers the colour presets and No icon plus each curated glyph
- **AND** choosing one stands beside the tag's name in the settings list itself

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

- **WHEN** a person opens the combined appearance popup for a card type, an initiative kind or a tag
- **THEN** its colour section offers the same eighteen named swatches
- **AND** the chosen colour applies where that vocabulary entry is read

#### Scenario: A new entry starts from an unused preset

- **WHEN** the vocabulary uses some presets and a new type or kind is started
- **THEN** its opening colour is the first unused preset, or a fresh hue once all eighteen are used

### Requirement: An initiative kind may carry an icon beside its name

An initiative kind SHALL carry an icon from the curated set, chosen in its combined appearance
popup in Board settings' Initiatives tab (rows and creation form) and carried by templates.
Wherever a kind is shown with a colour mark — its card header strip, boundary identity, drawer Kind
picker, card-menu Kind lists and template list — the icon SHALL draw in the kind's colour: its
chosen glyph or the default Launch rocket glyph when absent or unknown, never a dot. It derives
nothing.

#### Scenario: Choosing a kind icon in Board settings

- **WHEN** a person picks an icon for an initiative kind in its combined appearance popup and closes it
- **THEN** the kind trigger shows that icon in the kind's colour
- **AND** the kind header strip on every initiative that wears the kind shows the same icon in the kind's icon tone
- **AND** the drawer Kind picker and card-menu Kind lists show the icon in place of the colour dot

#### Scenario: Creating a kind with an icon

- **WHEN** a person opens New initiative kind, picks an icon and creates the kind
- **THEN** the new kind row shows the chosen icon
- **AND** the icon is saved with the kind

#### Scenario: Creating a kind without a custom icon

- **WHEN** a person creates an initiative kind without choosing an icon
- **THEN** the kind and its initiatives wear the default Launch rocket glyph in the kind's colour

#### Scenario: Clearing a kind icon

- **WHEN** a person chooses Default icon for an initiative kind
- **THEN** its card header strip and every listing return to the default Launch rocket glyph in the kind's colour
- **AND** no colour dot is drawn

#### Scenario: A kind icon survives a round trip

- **WHEN** a board with a kind icon is reloaded, saved as a template and copied into a new board
- **THEN** the icon is still carried by the kind and drawn on the new board's initiative cards
