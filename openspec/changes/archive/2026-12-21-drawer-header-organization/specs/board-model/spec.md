## ADDED Requirements

### Requirement: The drawer header keeps type, title and blocking in two rows

The card drawer's header SHALL put the item's type chip, when it has one, on the utility row with
the board chip and the watch, **Connections**, **More** and Close controls. The title SHALL sit
directly below on its own row with **Mark blocked** beside it while available. An item with no
type SHALL NOT reserve a blank band where the type chip would sit, and both typed and untyped
headers SHALL place the title at the same height below the utility row.

#### Scenario: A typed card

- **WHEN** a person opens a card that has a type
- **THEN** its type chip shares the utility row with Connections and Close
- **AND** the title sits directly below that row with Mark blocked on the same line

#### Scenario: A card with no type

- **WHEN** a person opens a card with type None
- **THEN** no type chip or empty type band is drawn above the title
- **AND** the title sits at the same height below the utility row as on a typed card
- **AND** Mark blocked stays beside the title
