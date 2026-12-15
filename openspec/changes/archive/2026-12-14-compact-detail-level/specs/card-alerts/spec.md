## MODIFIED Requirements

### Requirement: Blocked supersedes warning markers

When a card itself is blocked, it SHALL show the **Blocked** badge or marker alone in the top-right corner. It SHALL NOT also show warning badges at Full detail, the warning triangle at Summary or Compact detail, or the warning marker at Mini detail. The blocker-reason box, warning reasons in titles and hover readings, and the drawer's warnings remain available.

#### Scenario: A blocked card with a warning

- **WHEN** a card is blocked and also carries a warning
- **THEN** the top-right corner shows **Blocked** only
- **AND** no warning badge or marker is drawn beside it

#### Scenario: A blocked card at Summary or Mini

- **WHEN** a blocked card is drawn at Compact, Summary or Mini detail
- **THEN** it shows the blocked badge or marker
- **AND** it shows no warning triangle or warning marker

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child pip previews name their warnings, Mini, Compact and Summary readings keep their reasons in hover and accessible names, and the drawer keeps the full warning list.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before

## ADDED Requirements

### Requirement: Compact detail draws one line per card

The Detail dial SHALL offer **Compact** between Mini and Summary. A Compact card SHALL be one line: a type-coloured edge, the truncated title, the blocked badge or warning triangle, an initiative's percentage, the due chip and the first person. Its type, parent, people, dependencies and warning reasons SHALL be in its accessible name and tooltip. It SHALL still open, drag, take its menu and show selection, and the choice SHALL be remembered per board.

#### Scenario: A row reads at a glance

- **WHEN** a board is drawn at Compact detail
- **THEN** each card is one line under 36px tall
- **AND** its title, colour edge, due day and first person are on that line

#### Scenario: The row keeps the whole reading

- **WHEN** a Compact card is blocked or carries a warning
- **THEN** the row shows **Blocked** or the warning triangle alone
- **AND** its accessible name and tooltip carry the reason

#### Scenario: Compact behaves like any card

- **WHEN** a person clicks or drags a Compact card
- **THEN** the drawer opens or the card moves as at any detail
- **AND** the choice survives a reload
