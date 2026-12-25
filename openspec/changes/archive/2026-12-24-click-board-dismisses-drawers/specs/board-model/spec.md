## ADDED Requirements

### Requirement: Clicking the board dismisses any open board side drawer

On a wide board, pressing the board's empty ground SHALL dismiss whichever board side drawer is
open — a card, **Card filters** or **Board activity** — just as it dismisses an open card. A press
inside the drawer or on a control that opens its own panel SHALL NOT dismiss it. On a handheld
screen the panel covers the board and closes from its own Close control.

#### Scenario: A filter drawer open on a wide board

- **WHEN** a person clicks an empty part of the board while Card filters is open
- **THEN** the Card filters drawer closes and its Filters control reads collapsed

#### Scenario: An activity drawer open on a wide board

- **WHEN** a person clicks an empty part of the board while Board activity is open
- **THEN** the Board activity drawer closes and its Activity control reads unpressed

#### Scenario: Pressing inside a drawer

- **WHEN** a person presses content inside Card filters, Board activity or a card drawer
- **THEN** that drawer stays open
