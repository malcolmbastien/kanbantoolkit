## MODIFIED Requirements

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label, a colour and MAY carry one icon from the curated set. When set, the icon SHALL stand beside the type's name in menus and the header strip's icon tone on a card face. When absent or unknown, a card type SHALL draw the default Card check-square glyph and the reserved Initiative type the default Goal target glyph, both in its colour. The icon SHALL affect only display, never columns, status, rollup, WIP, filters or metrics. None SHALL never carry one.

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
- **THEN** its mark is the Goal target glyph in its colour

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** they can pick an icon or choose Default icon to return to the default glyph, beside the name and colour

### Requirement: A type's icon is picked from a popover, like its colour

The icon choice for a card type or initiative kind SHALL sit behind a trigger showing its custom glyph or category default, opening a panel that offers **Default icon** and each curated glyph. Tag and flow pickers offer **No icon** and each curated glyph. Choosing SHALL close the panel. A press outside it, or Escape, SHALL close it without closing Board settings, and focus SHALL return to the trigger.

#### Scenario: Picking a glyph

- **WHEN** a person opens the icon trigger for a type and chooses a glyph
- **THEN** the panel closes and the trigger shows that glyph

#### Scenario: Returning to the default

- **WHEN** a person opens the icon trigger for a type or kind and chooses Default icon
- **THEN** the panel closes and the trigger shows the category default glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the icon panel open
- **THEN** the panel closes, the settings dialog stays open, and the trigger holds focus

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

- **WHEN** a person opens a tag's icon trigger in Board settings, on the Tags tab
- **THEN** the icon popover offers No icon and each curated glyph
- **AND** choosing one stands beside the tag's name in the settings list itself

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
- **THEN** its menu row shows the Goal target glyph in its colour and no dot

#### Scenario: None in a priority or type menu

- **WHEN** a person opens a Priority or Type dropdown menu, including in the drawer, card menu or bulk triage bar
- **THEN** its None option is bare, with no icon, dash or dot
- **AND** choosing None shows plain None, with only its selected check mark when applicable

### Requirement: A card's type is a soft-tint header strip under a 3px cap

On Full and Summary a typed card SHALL draw a 3px cap over a soft-tinted header strip: 28px at Full, 24px at Summary. The strip carries its icon (chosen or default) and bold uppercase name at the left in the type's wash, hairline and contrast-safe ink; the name MUST NOT truncate and MAY wrap. On Full one status pill and one priority square sit right; Waiting on N sits on the parent row in the body. Type None and kindless initiatives draw none; initiative kinds and dependency identities share it.

#### Scenario: The seeded card types

- **WHEN** User Story, Task, Bug and Spike cards are drawn at Full in the light theme
- **THEN** User Story has cap `#0284c7`, strip `#f0f9ff`, hairline `#e0f2fe`, text `#0c4a6e` and icon `#0369a1`
- **AND** Task has cap `#64748b`, strip `#f2f6fa`, hairline `#e2e8f0` and text/icon `#334155`
- **AND** Bug has cap `#e11d48`, strip `#fff1f2`, hairline `#ffe4e6`, text `#881337` and icon `#be123c`
- **AND** Spike has cap `#d97706`, strip `#fffbeb`, hairline `#fef3c7`, text `#78350f` and icon `#b45309`

#### Scenario: A card with several warning badges

- **WHEN** a Full card with a type carries several warnings and waits on other work
- **THEN** its full type name sits in the header strip and is not clipped or ellipsized
- **AND** the strip's right holds at most one status pill and the priority square
- **AND** any further warnings sit in a secondary row in the body
- **AND** `Waiting on N` sits on the parent row in the body, not in the strip

#### Scenario: Header heights at Full and Summary

- **WHEN** the same typed card is shown at Full and then at Summary
- **THEN** its header strip is 28px at Full and 24px at Summary
- **AND** the 3px cap and the 20px priority square stay the same
- **AND** the Summary header is visibly tighter than Full

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no kind
- **THEN** no cap or tinted strip is drawn
- **WHEN** an initiative wears a kind
- **THEN** its kind uses the same cap and header strip and wraps its name rather than truncating

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or kind is drawn at Full or Summary
- **THEN** its identity is the same cap and soft-tinted header strip
- **AND** Compact keeps the left edge and Mini keeps the coloured tile

### Requirement: A Compact card embeds its type icon in the tinted left accent

At **Compact**, a non-blocked typed card SHALL draw a 4px saturated cap over a soft-tinted left
accent slice carrying its icon — chosen or default — in the header icon tone. An initiative uses
its kind's colour and icon; a kindless one draws no accent. No type label words appear; the name
stays in the reading. Type None keeps the 4px edge alone. A blocked card uses the blocked accent
instead. Boundary cards follow the same rule.

#### Scenario: A typed Compact card

- **WHEN** a non-blocked typed card is drawn at Compact detail
- **THEN** its tinted left accent slice carries the type icon in the type's icon tone
- **AND** the 4px saturated cap sits on the accent's left edge
- **AND** the type label words do not appear on the row
- **AND** the type name remains in the row's accessible name and hover reading

#### Scenario: An initiative at Compact

- **WHEN** a non-blocked initiative with a kind icon is drawn at Compact detail
- **THEN** its tinted left accent slice uses the kind's colour tokens and carries the kind icon
- **AND** a kindless initiative draws no accent or icon

#### Scenario: A blocked Compact card

- **WHEN** a card that would otherwise have a type or kind icon is blocked at Compact
- **THEN** the blocked accent replaces the type/kind accent and icon
- **AND** the blocked mark stays in the left accent with no separate Blocked pill

#### Scenario: A Compact card with no icon

- **WHEN** an unblocked Compact card has type None
- **THEN** no type icon is drawn beside the accent edge
- **AND** the 4px accent edge stands alone

#### Scenario: A boundary card at Compact

- **WHEN** an external dependency card with a typed identity is drawn at Compact detail
- **THEN** its type icon sits inside its tinted left accent slice
- **AND** the 4px cap bounds that slice on the left

### Requirement: An initiative kind may carry an icon beside its name

An initiative kind SHALL carry an icon from the curated set, chosen beside its colour in Board
settings' Initiatives tab (existing rows and creation form) and carried by templates. Wherever a
kind is shown with a colour mark — its card header strip, boundary identity, drawer Kind picker,
card-menu Kind lists and template list — the icon SHALL draw in the kind's colour: its chosen glyph
or the default Goal target glyph when absent or unknown, never a colour dot. It derives nothing.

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
- **THEN** the kind and its initiatives wear the default Goal target glyph in the kind's colour

#### Scenario: Clearing a kind icon

- **WHEN** a person chooses Default icon for an initiative kind
- **THEN** its card header strip and every listing return to the default Goal target glyph in the kind's colour
- **AND** no colour dot is drawn

#### Scenario: A kind icon survives a round trip

- **WHEN** a board with a kind icon is reloaded, saved as a template and copied into a new board
- **THEN** the icon is still carried by the kind and drawn on the new board's initiative cards
