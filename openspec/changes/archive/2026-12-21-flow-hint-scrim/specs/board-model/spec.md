## MODIFIED Requirements

### Requirement: A workflow row hints when more columns scroll off screen

A workflow row whose columns extend beyond its visible width SHALL show a subtle hint on an edge
with more content: a soft fade scrim and a round chevron signal vertically centered in the row.
The right hint SHALL show while content extends right; the left after scrolling past the start;
neither when the row fits or reaches that edge. The hint SHALL take no pointer events, change no
layout, and be hidden on handheld screens where the column strip names the columns.

#### Scenario: A workflow wider than the window

- **WHEN** a person opens a board whose Cards flow extends past the visible right edge
- **THEN** that row shows the right-edge scrim and vertically centered round chevron
- **AND** its left edge shows no hint while the row is at its start

#### Scenario: Scrolling to the far end

- **WHEN** the person scrolls that workflow row to its last column
- **THEN** the right hint disappears and the left hint appears
- **AND** scrolling to a middle position shows both hints

#### Scenario: Per-row hints

- **WHEN** two workflow rows both overflow and one is scrolled
- **THEN** only that row changes its hint states

#### Scenario: A row that fits has no hint

- **WHEN** every column of a workflow fits within the window
- **THEN** that row shows neither edge hint

#### Scenario: A handheld screen

- **WHEN** the board is read on a handheld screen
- **THEN** the edge hints are hidden while the header strip names the row's columns
