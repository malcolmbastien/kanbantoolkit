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
- **THEN** they can pick an icon or choose Default icon to return to the default glyph, beside the name and colour

### Requirement: A vocabulary mark draws its icon in colour or its dot, never both

A card type, initiative kind or tag shown with a colour mark beside its name SHALL draw one mark,
never both an icon and a dot, wherever listed or chosen: settings, menus, pickers, filters and
summaries. A card type or initiative kind SHALL draw its chosen icon or category default when
absent or unknown; a tag SHALL draw its chosen icon or colour dot. **None** SHALL be bare in
priority and type menus, including the drawer Type control, and keeps a dash where a type is listed
elsewhere.

#### Scenario: A card type with an icon

- **WHEN** the Bug card type carries its bug icon and rose colour
- **THEN** Board settings and the type menus show the rose bug icon with no colour dot beside it

#### Scenario: A tag with an icon

- **WHEN** the security tag carries its shield icon and rose colour
- **THEN** the tag picker, filter list and bulk tag menu show the rose shield with no colour dot
  beside it

#### Scenario: A card type without a custom icon

- **WHEN** a card type's icon is cleared or unknown
- **THEN** its list row and pickers show the Card check-square glyph in its colour
- **AND** no colour dot is drawn beside it

#### Scenario: An entry without an icon

- **WHEN** a tag's icon is cleared or unknown
- **THEN** its list row and pickers show its colour dot alone with no icon

#### Scenario: An initiative kind without an icon

- **WHEN** an initiative kind carries a colour and no custom icon
- **THEN** its menu row shows the Launch rocket glyph in its colour and no dot

#### Scenario: None in a priority or type menu

- **WHEN** a person opens a Priority or Type dropdown menu, including in the drawer, card menu or bulk triage bar
- **THEN** its None option is bare, with no icon, dash or dot
- **AND** choosing None shows plain None, with only its selected check mark when applicable

### Requirement: A workflow carries a colour and optional icon

Every board flow SHALL have a mark colour and MAY carry one curated icon, with colour and icon pickers beside its name in **Edit layout**. Choosing SHALL update the mark and save with the design without changing its name, columns, placements, rollups, WIP, filters or metrics. Without a custom icon a cards flow SHALL draw the default Card check-square glyph and an initiatives flow the default Launch rocket glyph, in its colour; unknown values fall back. No workflow header SHALL draw a dot.

#### Scenario: Choosing a workflow mark

- **WHEN** a person in **Edit layout** chooses Rose and the Bug icon for a workflow and saves
- **THEN** the workflow header shows the bug in rose, before and after a reload
- **AND** the workflow's columns and work are unchanged

#### Scenario: No icon

- **WHEN** a workflow carries no custom icon
- **THEN** a cards flow's header draws the Card check-square glyph in its mark colour
- **AND** an initiatives flow's header draws the Launch rocket glyph in its mark colour

#### Scenario: Returning to the default mark

- **WHEN** a person chooses Default icon for a workflow
- **THEN** its header returns to the kind's default glyph in its mark colour

### Requirement: An initiative kind may carry an icon beside its name

An initiative kind SHALL carry an icon from the curated set, chosen beside its colour in Board
settings' Initiatives tab (existing rows and creation form) and carried by templates. Wherever a
kind is shown with a colour mark — its card header strip, boundary identity, drawer Kind picker,
card-menu Kind lists and template list — the icon SHALL draw in the kind's colour: its chosen glyph
or the default Launch rocket glyph when absent or unknown, never a colour dot. It derives nothing.

#### Scenario: Choosing a kind icon in Board settings

- **WHEN** a person picks an icon for an initiative kind in Board settings' Initiatives tab and closes it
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
