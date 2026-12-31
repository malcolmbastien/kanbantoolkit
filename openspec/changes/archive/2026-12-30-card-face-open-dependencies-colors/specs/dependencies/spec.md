## MODIFIED Requirements

### Requirement: A Full card lists its dependency links

A Full card with at least one open dependency link SHALL show a **Links (N)** section below its
footer, and below its exit-criteria checklist when both are drawn. It SHALL list only open links in
two ordered groups: **Depends on** (*must finish first*) for items this card waits on, then
**Waiting on this** (*waiting on this card*) for items that wait on it. When no open link touches
the card, no Links section SHALL be drawn.

#### Scenario: Both directions on a Full card

- **WHEN** a Full card has an open dependency and another item openly waits on it
- **THEN** its **Links (2)** section lists the blocker under **Depends on** and the dependent under **Waiting on this**, each with its stage pill

#### Scenario: All dependency links are closed

- **WHEN** every dependency touching a Full card is satisfied or closed
- **THEN** no **Links** section is drawn on the card face
- **AND** those links remain readable in the Relationships drawer

### Requirement: A card-face link row names its item and stage

Each link row SHALL name the linked item with its current stage pill, using the Relationships
drawer's stage labels and palette, and SHALL show a **Blocked** badge when that linked item is
marked blocked. The row's hover reading SHALL include its blocked reason when present. Only open
links SHALL appear on the card face; satisfied and closed linked items SHALL stay in the drawer
only. Summary, Compact and Mini SHALL NOT draw the list.

#### Scenario: Satisfied and closed links

- **WHEN** a linked item has reached Done or the card itself has finished
- **THEN** the link does not appear in the card-face **Links** section
- **AND** it remains readable in the Relationships drawer

#### Scenario: Archived links

- **WHEN** a dependency points to an archived item
- **THEN** the archived item does not appear in the card-face **Links** section and remains in the drawer

#### Scenario: Blocked linked item

- **WHEN** a linked item in **Depends on** or **Waiting on this** is marked blocked
- **THEN** its link row shows the **Blocked** badge and includes the blocked reason in its hover title
- **AND** an unblocked linked item shows no Blocked badge

#### Scenario: Other detail levels

- **WHEN** the board is drawn at Summary, Compact or Mini detail
- **THEN** no card-face **Links** section is drawn

## ADDED Requirements

### Requirement: Card-face dependency colours signal direction and blockage

On the card face, **Depends on** SHALL use an amber accent for its label, arrow mark and row edge;
**Waiting on this** SHALL use indigo; and a row whose linked item is blocked SHALL use a rose row
edge with its rose **Blocked** badge. Green SHALL NOT be used for the dependency group accent.

#### Scenario: Reading dependency direction and blockage

- **WHEN** a Full card shows open links in both directions and one linked item is blocked
- **THEN** the Depends on group and its normal row edges are amber
- **AND** Waiting on this is indigo
- **AND** the blocked linked item's row edge and badge are rose
