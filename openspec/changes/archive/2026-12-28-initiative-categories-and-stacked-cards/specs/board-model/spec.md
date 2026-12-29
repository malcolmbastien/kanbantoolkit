## ADDED Requirements

### Requirement: A wide initiative card wears a stacked identity

A wide initiative card SHALL wear a rounded surface with a pale stacked sheet peeking below it,
an uppercase **Initiative** label with a target glyph and a `done/total cards` pill with a layers
glyph counting delivery leaves. It shows title, lineage,
pips, progress bar, percentage, tags and people. A category adds its soft-tint cap strip above the
identity row; none with no category. Empty initiatives draw no pill, percentage or bar.

#### Scenario: An initiative at Full

- **WHEN** an initiative with delivery work below it is drawn at Full
- **THEN** its bottom stack, Initiative label, cards pill, progress bar, percentage and people are
  visible

#### Scenario: Blocked initiative

- **WHEN** an initiative is blocked
- **THEN** its surface and stack use the blocked rose palette

### Requirement: Initiative cards stay distinct at Summary, Compact and Mini

At Summary an initiative keeps its bottom stack, Initiative label, cards pill, title, progress bar
and percentage without an item-count line. At Compact it uses its category's tinted accent slice
and icon, or no accent when it has no category; Mini keeps its indigo type tile. Every initiative
can carry a board-owned category from the drawer, context menu and settings, and every surface calls
that vocabulary Category.

#### Scenario: Category controls

- **WHEN** a person opens Board settings, a template editor, the card menu or the drawer
- **THEN** each offers the board's initiative categories labelled Category, never Kind
