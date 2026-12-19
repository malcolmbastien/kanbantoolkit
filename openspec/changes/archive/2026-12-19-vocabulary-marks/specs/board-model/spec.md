## ADDED Requirements

### Requirement: A vocabulary mark draws its icon in colour or its dot, never both

A card type, initiative kind or tag shown with a colour mark beside its name SHALL draw its icon
in the entry's colour when a valid icon is set, and a colour dot in that colour otherwise — never
both. This holds wherever the entry is listed or chosen: settings, menus, pickers, filters and
summaries. An absent or unknown icon falls back to the dot; **None** remains a dash where it means
no type.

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
