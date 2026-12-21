## MODIFIED Requirements

### Requirement: A vocabulary mark draws its icon in colour or its dot, never both

A card type, initiative kind or tag shown with a colour mark beside its name SHALL draw its valid
icon in that colour, or a colour dot in that colour otherwise, never both, wherever it is listed
or chosen: settings, menus, pickers, filters and summaries. An absent or unknown icon falls back
to the dot. **None** SHALL be bare with no mark or dash in priority and type dropdown menus,
including the drawer Type control, and keeps a dash where a type is listed elsewhere.

#### Scenario: A card type with an icon

- **WHEN** the Bug card type carries its bug icon and rose colour
- **THEN** Board settings and the type menus show the rose bug icon with no colour dot beside it

#### Scenario: A tag with an icon

- **WHEN** the security tag carries its shield icon and rose colour
- **THEN** the tag picker, filter list and bulk tag menu show the rose shield with no colour dot
  beside it

#### Scenario: An entry without an icon

- **WHEN** a card type's or tag's icon is cleared or unknown
- **THEN** its list row and pickers show its colour dot alone with no icon

#### Scenario: An initiative kind without an icon

- **WHEN** an initiative kind carries a colour and no icon
- **THEN** its menu row shows its colour dot alone with no icon

#### Scenario: None in a priority or type menu

- **WHEN** a person opens a Priority or Type dropdown menu, including in the drawer, card menu or bulk triage bar
- **THEN** its None option is bare, with no icon, dash or dot
- **AND** choosing None shows plain None, with only its selected check mark when applicable
