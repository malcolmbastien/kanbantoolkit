## MODIFIED Requirements

### Requirement: The drawer header keeps type, title and blocking in two rows

The drawer header SHALL put the type chip, when present, and the board chip on the utility row with watch, **Connections**, **More** and Close; the title and **Mark blocked** sit below. On a card from another board, the board chip SHALL name that board and open the card there; away from a board, **Open on board** appears. Chip labels SHALL stay whole and wrap rather than clip; an untyped item leaves no blank band and a long title wraps in full.

#### Scenario: A typed card

- **WHEN** a person opens a card that has a type
- **THEN** its type chip shares the utility row with Connections and Close
- **AND** the title sits directly below that row with Mark blocked on the same line

#### Scenario: A card from another board

- **WHEN** a person opens a card whose board differs from the board in front of them
- **THEN** its type chip and the chip naming its board show their full labels
- **AND** the board chip is the control that opens the card on its own board
- **AND** no separate Open on board button crowds the utility row

#### Scenario: A narrow utility row

- **WHEN** the type and board chips do not fit beside the controls
- **THEN** the chips wrap whole onto another line within the utility row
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
