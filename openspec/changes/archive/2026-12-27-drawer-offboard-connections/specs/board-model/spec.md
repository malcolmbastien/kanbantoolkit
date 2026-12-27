## MODIFIED Requirements

### Requirement: The drawer header keeps type, title and blocking in two rows

The drawer header SHALL put the type chip, when present, on the utility row with watch,
**Connections**, **More** and Close; the title and **Mark blocked** sit below. A card from another
board SHALL NOT draw a board chip or an Open on board button beside the type; the notice under
the title is the one board link in the drawer. Type chip labels SHALL stay whole and wrap rather
than clip; an untyped item leaves no blank band and a long title wraps in full.

#### Scenario: A typed card

- **WHEN** a person opens a card that has a type
- **THEN** its type chip shares the utility row with Connections and Close
- **AND** the title sits directly below that row with Mark blocked on the same line

#### Scenario: A card from another board

- **WHEN** a person opens a card whose board differs from the board in front of them
- **THEN** its type chip shows its full label
- **AND** no board chip or Open on board control sits in the utility row
- **AND** the notice under the title carries the Open on action for its board

#### Scenario: A narrow utility row

- **WHEN** the type chip and the utility-row controls share a narrow drawer
- **THEN** the type chip wraps whole rather than clipping
- **AND** the controls keep their size and remain visible

#### Scenario: A card with no type

- **WHEN** a person opens a card with type None
- **THEN** no type chip or empty type band is drawn above the title
- **AND** the title sits at the same height below the utility row as on a typed card
- **AND** Mark blocked stays beside the title

#### Scenario: A long title

- **WHEN** a card has a title too long for one line in the drawer
- **THEN** the title wraps onto multiple lines and the field grows to show every line
- **AND** no line is clipped vertically and nothing runs off the side
- **AND** Mark blocked stays beside the top of the title

### Requirement: A drawer opened off the card's page says where it lives

When a card is opened on another board, or away from a board view, the drawer SHALL show a
full-width notice under the title on every tab with a bold line naming the card's board, short
copy naming the board being viewed when it differs and saying edits still change the card where
it lives, and an **Open on <board>** control carrying an external-link icon. The utility row
SHALL NOT repeat the board link or draw an Open on board button.

#### Scenario: A card from another board

- **WHEN** a person opens a card on Team Nova while viewing Team Atlas
- **THEN** the notice names Team Nova and Team Atlas in short copy saying edits still change the card on Team Nova
- **AND** its Open on Team Nova control carries an external-link icon and opens the card there

#### Scenario: A card opened away from a board

- **WHEN** a person opens a card while viewing a non-board view
- **THEN** the notice names its board and says it was opened away from a board
- **AND** its Open on control opens the card on that board

## REMOVED Requirements

### Requirement: The drawer board chip reads the board's own name

**Reason**: The duplicate board chip beside the type is removed; the off-board notice is the single board link and Open action.

**Migration**: Use the Open on control in the off-board notice.

### Requirement: Connections on an off-board card opens its board

**Reason**: Navigating to the card's own board hides cross-board connections on a program board; the lens now scopes the board in front of the reader.

**Migration**: See **Connections on an off-board card scopes where the reader is**.

## ADDED Requirements

### Requirement: Connections on an off-board card scopes the current board

Activating **Connections** on a card whose own board differs from the board in front of the
reader SHALL keep the reader on that current board, keep the drawer open, and scope its
connections lens to the card. Its tooltip SHALL say it shows the item's connections rather than
naming another board. On a program board the lens SHALL include edges to connected cards the
board renders, including cards from linked workflows across boards.

#### Scenario: Connections from another board

- **WHEN** a person opens Connections on a card from Team Nova while viewing Team Atlas
- **THEN** Team Atlas stays in the board view with the drawer still open
- **AND** the card's notice still names Team Nova and the connections lens is active on Team Atlas

#### Scenario: Connections across a program board

- **WHEN** a person opens Connections on a card from a linked Team Nova workflow band on the Product Delivery program board
- **THEN** the program board stays in view with its drawer open
- **AND** the lens draws the edge between that card and its connected initiative on the program board

#### Scenario: Connections on the card's own board

- **WHEN** the card is already on the board in front of the reader
- **THEN** Connections toggles the lens on that board without navigating

### Requirement: Connections away from a board opens the card's board

Away from a board surface, activating **Connections** SHALL open the card's board in the board
view with the drawer still open, scope the lens there and name that board in the tooltip.

#### Scenario: Connections away from a board

- **WHEN** a person opens Connections on a card while viewing a non-board view
- **THEN** the card's board opens in the board view with the drawer still open and the lens scoped there
