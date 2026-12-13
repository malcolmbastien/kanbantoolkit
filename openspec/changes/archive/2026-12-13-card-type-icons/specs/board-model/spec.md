## ADDED Requirements

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label and a colour, and MAY carry one icon from the app's curated set. When set, the icon SHALL stand beside the type's name in the type's colour on the card face and in the type menu. When absent or not recognised, nothing SHALL be drawn in its place. The icon SHALL be a label only: it SHALL NOT affect columns, status, rollup, WIP, filters or metrics. The built-in None type SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG**
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** a type carries no icon
- **THEN** its chip and menu row read exactly as they did before, name and colour only

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** they can pick an icon or clear it to none, beside the name and colour

### Requirement: The board bar offers Edit layout before Board settings

The board bar SHALL offer **Edit layout** before **Board settings**, in the bar and in the narrow-window menu alike, and the command palette's action SHALL use the same words. **Edit layout** SHALL open the lane and flow editor; **Board settings** SHALL open the settings dialog. Their permissions SHALL NOT change.

#### Scenario: The pair, in order

- **WHEN** a person reads the board bar on a board they may design and set up
- **THEN** **Edit layout** stands before **Board settings**

#### Scenario: The narrow window

- **WHEN** the bar's actions step into the More actions menu
- **THEN** **Edit layout** still precedes **Board settings** there
