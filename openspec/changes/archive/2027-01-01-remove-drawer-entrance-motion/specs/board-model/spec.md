## MODIFIED Requirements

### Requirement: Small state changes use short one-shot motion

Creation, overlay entry, blocking, completion and progress changes SHALL animate only the changed
element with one shared curve and no bounce: a settle for new items, rise for sheets, menus and
pickers, reveal for blocker callouts and blocked wash, stamp settle and check draw for completion,
and a width/colour glide for progress. Motion SHALL be one-shot, exits instant, and reduced motion
SHALL make it instant.

#### Scenario: A new item is created

- **WHEN** a card, option or initiative is created on a visible board
- **THEN** the new item fades and rises into its lane once
- **AND** existing cards, a board opening and a filter change do not take the entrance

#### Scenario: A sheet or menu opens

- **WHEN** a phone sheet or a floating menu opens
- **THEN** the sheet rises from the foot and the menu rises from its trigger
- **AND** closing them is instant

#### Scenario: A card becomes blocked

- **WHEN** an item becomes blocked
- **THEN** its blocked callout reveals with a slight fade and shift and the card surface warms once
- **AND** an already-blocked card opening does not replay the reveal

#### Scenario: A card becomes done

- **WHEN** an item becomes done
- **THEN** its Done stamp settles once and its check draws
- **AND** cards already done when a board opens show the stamp still

#### Scenario: Progress changes

- **WHEN** delivery stage counts change
- **THEN** the stage segments glide to their new widths and colours over 300ms

#### Scenario: Reduced motion

- **WHEN** the person prefers reduced motion
- **THEN** every change above happens immediately with the final state shown

## ADDED Requirements

### Requirement: Wide side drawers open instantly

Wide side drawers SHALL open instantly with no slide, fade or transform, so the board and page
never shift sideways or gain a horizontal scrollbar.

#### Scenario: Opening a wide side drawer

- **WHEN** a person opens a card, filters or board activity in a side drawer on a wide window
- **THEN** the drawer appears immediately with no slide, fade or transform
- **AND** the page gains no horizontal overflow or scrollbar
