## MODIFIED Requirements

### Requirement: Board cards read work factually and consistently

Every board card SHALL use one compact fixed-height anatomy: a clear kind badge showing its icon
and Team, Program or Portfolio words separate from the board title; a reserved 2-line description
area; a structured reading strip; and a category/labels footer. Only a favourite star and kebab
SHALL be card actions. Work reading shows Open, Blocked, Waiting and Discovery; portfolios show
Objectives, On track, Watch and At risk. No verdict copy like “All healthy” appears.

#### Scenario: A board has blocked work

- **WHEN** a board has open work and at least one blocked item
- **THEN** its summary strip names the open and blocked counts with small marks
- **AND** the counts are derived from the board's current work

#### Scenario: A board has no open work

- **WHEN** a board has no open work
- **THEN** its reading shows Open 0
- **AND** it still shows every factual field with zero where it applies

#### Scenario: A work board card

- **WHEN** a Team or Program board with blocked and discovery work is drawn on Workspace Home
- **THEN** its kind badge shows the icon and type words separately from the board title, its reading shows all four factual fields including zeroes, and only star and kebab actions sit on the card

#### Scenario: Two cards, one description

- **WHEN** one card has a description and another has none
- **THEN** both keep the same height and anatomy, the first shows its clamped description and the second reserves the same space with no filler copy

#### Scenario: A long reading label

- **WHEN** a portfolio card reads its four-cell strip
- **THEN** every label wraps inside its cell and is never truncated or clipped
- **AND** the four cells keep equal widths and their values aligned across the strip

### Requirement: A portfolio card reads its objectives and health

A portfolio card SHALL use the same compact card anatomy and a four-cell factual reading strip:
**Objectives**, **On track**, **Watch** and **At risk**, including zero counts. It SHALL show no
open, blocked, waiting or No coverage counts and no judgemental summary.

#### Scenario: A portfolio card reads its objectives and health

- **WHEN** a portfolio board has objectives in its focused period
- **THEN** its card shows four equal factual reading cells matching the portfolio period summary
- **AND** it shows no open, blocked, waiting, No coverage or “All healthy” wording

#### Scenario: A portfolio with no objectives

- **WHEN** a portfolio board has no objectives in its focused period
- **THEN** its reading shows Objectives 0 with the other factual fields at zero
