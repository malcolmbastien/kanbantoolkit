## REMOVED Requirements

### Requirement: Warning chips stay on one row without layout shift

**Reason**: Initiative warnings now use stacked rows with their reasons visible, not a scrolling chip strip.

**Migration**: See **Warning boxes stack each pill above its reason with dividers**.

### Requirement: Warning chips are not clipped by their scrolling strip

**Reason**: The initiative warning chip strip and its scrollport padding are removed.

**Migration**: See **Warning boxes stack each pill above its reason with dividers**.

### Requirement: Every initiative warning chip carries its expand chevron

**Reason**: Initiative warning reasons and affected cards are always visible in stacked rows; no chip expands.

**Migration**: See **Warning boxes stack each pill above its reason with dividers**.

### Requirement: Card warnings stack each pill above its reason with dividers

**Reason**: The stacked layout now covers initiative warnings as well as card and parent warnings.

**Migration**: See **Warning boxes stack each pill above its reason with dividers**.

## MODIFIED Requirements

### Requirement: Named warning items are links

A quoted item title in a warning's reason SHALL be an inline control that opens that item, in the
item drawer's card warnings, initiative warnings and parent warnings. Named card and
initiative titles SHALL use curly quotation marks wherever they are linked in a warning, including
a parent warning's named initiative. Unnamed reasons SHALL remain plain text.

#### Scenario: Opening a named blocker

- **WHEN** a card's waiting warning reads `Waits on “Lakehouse ingest pipeline” — not done yet`
- **THEN** the quoted title is a control
- **AND** activating it opens Lakehouse ingest pipeline in the item panel

#### Scenario: A named item in an initiative warning

- **WHEN** an initiative warning reason names one card below and its blocker
- **THEN** both quoted titles open their items

#### Scenario: A parent warning names its initiative

- **WHEN** a card shows a finding from its parent initiative
- **THEN** the parent title is quoted and opens that initiative

## ADDED Requirements

### Requirement: Warning boxes stack each pill above its reason with dividers

A card's warning box, its parent-initiative warning box, and an initiative's warning box SHALL
stack each warning as a pill above its explanation sharing one left edge, with a subtle divider
and padding between rows. Long reasons and named references SHALL wrap inside the box without
widening it; an initiative warning SHALL list its affected cards beneath its reason without an
expand control. A warning box SHALL NOT draw its own Open on the board link.

#### Scenario: Reading several card warnings

- **WHEN** a person opens a card carrying several warnings with different labels and reason lengths
- **THEN** each warning pill sits above its explanation at the same left edge as the reasons
- **AND** a subtle divider with padding separates each later warning

#### Scenario: A warning of any length

- **WHEN** a card warning has a long reason naming a long dependency or blocker
- **THEN** the explanation and the named reference wrap inside the warning box
- **AND** the warning row and warning box do not overflow or widen

#### Scenario: A parent warning

- **WHEN** a card shows findings under From the parent initiative
- **THEN** those warnings use the same stacked pill-above-reason rows with dividers

#### Scenario: Initiative warnings

- **WHEN** a person opens an initiative carrying several warnings, including one naming cards
- **THEN** every warning stacks its pill above its reason with dividers and lists its affected cards beneath the reason
- **AND** no warning uses an expand chevron or scrolling chip strip

#### Scenario: Read-only initiative warnings

- **WHEN** a person opens an off-board initiative read-only
- **THEN** its warning reasons and affected cards are visible without expanding a chip
- **AND** only the off-board notice offers an Open on link for its board
