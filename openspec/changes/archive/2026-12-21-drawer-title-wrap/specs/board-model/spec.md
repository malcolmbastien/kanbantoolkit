## MODIFIED Requirements

### Requirement: The drawer header keeps type, title and blocking in two rows

The drawer header SHALL put the type chip, when present, and the board chip on the utility row
with watch, **Connections**, **More** and Close, and the title and **Mark blocked** on the row
below. An item with no type SHALL leave no blank band for the chip. A long title SHALL wrap and
grow the field to show every line without clipping or sideways scrolling, with **Mark blocked**
aligned to the top.

#### Scenario: A typed card

- **WHEN** a person opens a card that has a type
- **THEN** its type chip shares the utility row with Connections and Close
- **AND** the title sits directly below that row with Mark blocked on the same line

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
