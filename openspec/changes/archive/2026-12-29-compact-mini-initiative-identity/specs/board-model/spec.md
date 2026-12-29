## MODIFIED Requirements

### Requirement: Initiative cards stay distinct at Summary, Compact and Mini

At Summary an initiative SHALL keep its bottom stack, Initiative label, cards pill, title, progress bar and percentage without an item-count line. Compact and Mini SHALL keep their initiative identity as specified below. Every initiative SHALL be able to carry a board-owned category from the drawer, context menu and settings, and no surface calls that vocabulary a kind.

#### Scenario: An initiative at Summary

- **WHEN** the same initiative is drawn at Summary
- **THEN** the Initiative label, cards pill, title, progress bar, percentage and bottom stack shadow are visible without an item-count line

#### Scenario: Category controls

- **WHEN** a person opens Board settings, a template editor, the card menu or the drawer
- **THEN** each offers the board's initiative categories labelled Category, never Kind
- **AND** every surface labels that vocabulary Category

## ADDED Requirements

### Requirement: Compact and Mini initiatives keep a stacked identity

At Compact an initiative SHALL always show an accent slice — its category tint and icon when set, otherwise reserved indigo with a Target glyph — a bottom stack cue and its rollup percentage. At Mini it SHALL keep a 24×24 hit area with a smaller stacked tile and a Target glyph, category-coloured when set, and its status dot top-right. Hover and accessible readings SHALL name Initiative.

#### Scenario: A bare Compact initiative

- **WHEN** a bare initiative is drawn at Compact
- **THEN** it wears the indigo Target accent slice and a bottom stack cue
- **AND** its accessible and hover readings name Initiative
- **AND** its row height stays within the Compact floor

#### Scenario: A categorized Compact initiative

- **WHEN** an initiative with a category is drawn at Compact
- **THEN** the accent slice uses the category tint and icon with the stack cue

#### Scenario: A Mini initiative

- **WHEN** an initiative is drawn at Mini
- **THEN** it keeps a 24×24 hit area with a smaller stacked tile, Target glyph and top-right status dot
- **AND** a category tints the tile while a blocked initiative uses a rose stack
