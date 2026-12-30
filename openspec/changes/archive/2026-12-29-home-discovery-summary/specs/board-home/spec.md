## ADDED Requirements

### Requirement: A board card reads live discovery work separately

A work board card SHALL add a **Discovery** count with a small lightbulb mark to its summary strip
when the board has live, non-archived options in its discovery flow. Its tooltip SHALL break the
count down by **Ideas**, **Explore** and **Ready to commit**. No Discovery count SHALL appear
without live discovery options or on a portfolio card, and discovery options SHALL NOT enter the
open, blocked or waiting counts.

#### Scenario: A board has discovery work

- **WHEN** a work board has live discovery options in its discovery flow
- **THEN** its summary strip shows how many are in Discovery with a lightbulb mark
- **AND** the tooltip names the option count for Ideas, Explore and Ready to commit
- **AND** the open, blocked and waiting counts remain delivery-only

#### Scenario: A board has no live discovery work

- **WHEN** a board has no discovery flow, no live option in it, or only archived options
- **THEN** its summary strip shows no Discovery count

#### Scenario: A board with nothing open still shows Discovery work

- **WHEN** a work board has no open delivery work but has live discovery options
- **THEN** its summary strip says **Nothing open** and still shows its Discovery count
