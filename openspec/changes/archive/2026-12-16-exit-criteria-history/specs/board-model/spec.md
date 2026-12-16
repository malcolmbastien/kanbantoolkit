## ADDED Requirements

### Requirement: Exit-criteria ticks are kept in the card's history

Ticking or unticking a cell's exit criterion SHALL append an entry to the card's history with the
author and time, of kind `edited`, reading `Ticked exit criterion “<text>”` or
`Unticked exit criterion “<text>”`; a criterion no lane lists any more SHALL read without its text.
Unknown criteria, archived cards and the 500-tick ceiling SHALL append nothing. The entry SHALL
survive sync and reload, appear in Flow & History, and change no status, rollup, WIP or filters.

#### Scenario: Ticking a criterion

- **WHEN** a person ticks “Ready for review” on the card's checklist or in its drawer
- **THEN** the card's history gets an `edited` entry reading `Ticked exit criterion “Ready for review”`
- **AND** Flow & History shows the tick with the person and time

#### Scenario: Unticking a criterion

- **WHEN** a person unticks “Reviewed” while its lane still lists it
- **THEN** the card's history gets an `edited` entry reading `Unticked exit criterion “Reviewed”`

#### Scenario: An orphaned tick

- **WHEN** a person unticks a criterion no lane lists any more
- **THEN** the history entry reads `Unticked exit criterion`, without inventing a name

#### Scenario: A refused no-op

- **WHEN** a person or caller ticks an unknown criterion, a card is archived, or the 500-tick ceiling is reached
- **THEN** no history entry is written

#### Scenario: The entry reaches the server

- **WHEN** the card with the tick entry syncs to the instance
- **THEN** its item-log page returns the same entry with its author and time
