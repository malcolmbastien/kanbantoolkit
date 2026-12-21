## ADDED Requirements

### Requirement: A workflow row hints when more columns scroll off screen

A workflow row whose columns extend beyond its visible width SHALL show a subtle fade with a
small chevron on an edge with more content. The right hint SHALL show while content extends right;
the left hint SHALL show once scrolled past its start; neither SHALL show when the row fits or
reaches that edge. The hint SHALL take no pointer events, change no layout or scrolling, and be
hidden on handheld screens where the column strip already names every column.

#### Scenario: A workflow wider than the window

- **WHEN** a person opens a board whose Cards flow extends past the visible right edge
- **THEN** that row shows the right-edge fade and chevron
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
