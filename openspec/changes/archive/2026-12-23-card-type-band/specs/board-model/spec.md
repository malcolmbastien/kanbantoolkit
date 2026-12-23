## ADDED Requirements

### Requirement: A card's type is a top band, never a header chip

On **Full** and **Summary** a card with a type other than None SHALL wear it as a full-width band
across the top in the type's colour, with contrast-safe ink, its icon when present and its full
name. The name SHALL NOT be truncated; it MAY wrap. The band SHALL replace the top stripe and header
type chip, leaving the header row to state badges alone. Other cards keep their type treatment,
except external dependency cards, which use the same band.
#### Scenario: A card with several warning badges

- **WHEN** a Full or Summary card with a type carries several warning badges or waits on other work
- **THEN** its type name is shown in full in the band across the top
- **AND** the warning badges sit on their own row beneath the band, across the card's width
- **AND** no type name is cut off or ellipsized

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no kind
- **THEN** no top band is drawn
- **WHEN** an initiative wears a kind
- **THEN** its kind band occupies the same top edge and wraps its name rather than truncating it

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or kind is drawn at Full or Summary
- **THEN** its identity is the same full-width top band
- **AND** Compact keeps the left edge and Mini keeps the coloured tile

## MODIFIED Requirements

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label and a colour, and MAY carry one icon from the app's curated set. When set, the icon SHALL stand beside the type's name on the card face and in the type menu; on a card face it sits inside the type's top band in the band's contrasting ink. When absent or not recognised, nothing SHALL be drawn in its place. The icon SHALL be a label only: it SHALL NOT affect columns, status, rollup, WIP, filters or metrics. The built-in None type SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG**
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** a type carries no icon
- **THEN** no icon or empty icon slot is drawn beside its name in its band or menu row, only its name and colour

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** they can pick an icon or clear it to none, beside the name and colour

### Requirement: Card titles lead the card face

At **Full** detail a card's title SHALL use the title type step (15 px, 16 px on a phone), on cards
and initiative cards alike. At **Summary**, **Compact** and the **Mini** hover layer the title SHALL
use body scale (13 px, 15 px on a phone). The title SHALL remain the largest text on the card face,
and existing wrapping and truncation rules SHALL stay unchanged.

#### Scenario: A Full card

- **WHEN** a board is drawn at Full detail
- **THEN** the card title's font size is 15 px on a wide window
- **AND** the type band's label remains smaller than the title

#### Scenario: Summary and Compact

- **WHEN** the board is drawn at Summary or Compact detail
- **THEN** the card title's font size is 13 px
