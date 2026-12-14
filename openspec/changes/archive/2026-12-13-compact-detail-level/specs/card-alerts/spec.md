## MODIFIED Requirements

### Requirement: Blocked supersedes warning markers

When a card itself is blocked, it SHALL show the **Blocked** badge or marker alone in the top-right corner. It SHALL NOT also show warning badges at Full detail, the warning triangle at Summary or Compact detail, or the warning marker at Mini detail. The blocker-reason box, warning reasons in titles and hover readings, and the drawer's warnings remain available.

#### Scenario: A blocked card with a warning

- **WHEN** a card is blocked and also carries a warning
- **THEN** the top-right corner shows **Blocked** only
- **AND** no warning badge or marker is drawn beside it

#### Scenario: A blocked card at Summary or Mini

- **WHEN** a blocked card is drawn at Summary, Compact or Mini detail
- **THEN** it shows the blocked badge or marker
- **AND** it shows no warning triangle or warning marker

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child pip previews name their warnings, Mini, Compact and Summary readings keep their reasons in hover and accessible names, and the drawer keeps the full warning list.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before

#### Scenario: A Compact card's warning

- **WHEN** a reader hovers or focuses the warning marker of a card at Compact detail
- **THEN** its reasons are given in the same words as at Summary detail
