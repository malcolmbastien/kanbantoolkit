## MODIFIED Requirements

### Requirement: A card-face link row names its item and stage

Each link row SHALL name the linked item with its current stage pill, using the Relationships
drawer's stage labels and palette, and SHALL show a **Blocked** badge when that linked item is
marked blocked. The row's hover reading SHALL include its blocked reason when present. Satisfied and
closed links SHALL be listed; archived linked items SHALL stay in the drawer only. Summary, Compact
and Mini SHALL NOT draw the list.

#### Scenario: Satisfied and closed links

- **WHEN** a linked item has reached Done or the card itself has finished
- **THEN** the link still appears in **Links (N)** with its stage pill
- **AND** it does not increase the open **Waiting on N** count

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
