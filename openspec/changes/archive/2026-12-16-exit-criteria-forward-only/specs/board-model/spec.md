## RENAMED Requirements

- FROM: `### Requirement: A card cannot leave a cell with an unticked exit criterion`
- TO: `### Requirement: A card cannot move forward out of a cell with an unticked exit criterion`

## MODIFIED Requirements

### Requirement: A card cannot move forward out of a cell with an unticked exit criterion

A card SHALL NOT leave a cell with unticked exit criteria unless the move goes backwards to an
earlier stage. Moving within the same cell or to an earlier stage SHALL remain allowed. A cell with
no criteria, and a card with all of them ticked, SHALL NOT refuse the move. A refusal SHALL name the
cell and the unticked count and carry code `exit_criteria_open` with details
`{ laneId, laneName, remaining }`.

#### Scenario: An unticked criterion stops the move

- **WHEN** a card in a cell with two criteria has one ticked and is dragged to a later-stage cell
- **THEN** the card stays in its cell at its place
- **AND** the refusal says the cell has 1 unticked exit criterion

#### Scenario: Moving backwards still works

- **WHEN** a card in a cell with unticked criteria is moved to an earlier-stage cell
- **THEN** the card moves and no exit-criteria refusal is raised

#### Scenario: Repositioning inside the cell still works

- **WHEN** a card in that cell is dropped at another place within the same cell
- **THEN** its position changes and it stays in the cell

#### Scenario: All criteria ticked

- **WHEN** every criterion of the cell is ticked and the card is moved to another cell
- **THEN** it moves and keeps its ticks

#### Scenario: Entering a cell that lists criteria

- **WHEN** a card in a cell with no criteria is moved into a cell that lists criteria
- **THEN** the card moves; only the cell being moved forward out of is checked

### Requirement: Exit-criteria refusals are uniform and cannot be waived

Every forward move path — drag, the card menu, the panel's Column control, bulk move, command
palette, `/api/v1` and MCP — SHALL refuse in the same words, before the WIP policy. A backward move
to an earlier stage SHALL pass. A WIP reason SHALL NOT waive the gate. The app SHALL announce the
refusal as it does a blocked WIP move, and a tick SHALL stay on the card after it leaves.

#### Scenario: The API refuses in the domain's words

- **WHEN** a token moves a card whose current cell has an unticked criterion to a later stage
- **THEN** the answer is `422` with error code `exit_criteria_open` and details naming the cell and `remaining`

#### Scenario: The API allows a backward move

- **WHEN** a token moves that card to an earlier stage
- **THEN** the answer is `200` and the card moves

#### Scenario: A WIP reason does not waive it

- **WHEN** the destination is full under `justify` and the card's cell has an unticked criterion
- **THEN** the move is refused for its exit criteria before a reason is asked

#### Scenario: A bulk move is refused whole

- **WHEN** a forward group move includes a card whose cell has an unticked criterion
- **THEN** no card in the group moves and the refusal says why

### Requirement: A refused exit-criteria move shows a visible notice

When a forward move is refused because the card's cell has unticked exit criteria, the app SHALL show
a visible notice naming the card (or bulk count) and the cell's remaining count, listing the unticked
criteria for one card. It SHALL dismiss itself after a timer and MAY be dismissed manually sooner.
It SHALL also close when the card is opened, its criterion is ticked, a move succeeds, or the board
or view changes. It SHALL NOT block the board or change any work.

#### Scenario: A single card is refused

- **WHEN** a person drags a card forward out of a cell whose exit criteria are unticked
- **THEN** the card stays in its cell and a visible amber notice names the card and the cell
- **AND** the notice lists the unticked criteria and offers manual dismissal
- **AND** the screen-reader announcement carries the same refusal

#### Scenario: Reviewing from the notice

- **WHEN** the notice is visible
- **THEN** it does not offer a button to open the card's drawer
- **AND** the card can still be opened from the board

#### Scenario: The notice clears

- **WHEN** the person dismisses it manually, its timer elapses, they tick a criterion on the card, open the card, move successfully, or change board or view
- **THEN** the notice is gone

#### Scenario: A bulk refusal

- **WHEN** a forward group move or board handoff is refused because one card's cell has unticked criteria
- **THEN** the notice says how many cards were not moved and names the cell and remaining count
- **AND** it does not offer a single card's drawer

### Requirement: An exit-criteria move previews its refusal while dragging

While a card or group is dragged forward over a destination leaving a cell with unticked exit
criteria, the preview SHALL refuse: the gap turns rose and a hint in front of the dragged card reads
**Exit criteria open** with the cell and remaining count. The target lane carries `data-drop-refusal`
and a no-drop cursor, and no card changes. Repositioning, a backward move or a fully ticked cell
SHALL keep the ordinary gap; releasing SHALL raise the move-blocked notice.

#### Scenario: Dragging over another cell with a criterion open

- **WHEN** a person drags a card in Backlog with one unticked exit criterion over Done
- **THEN** Done's would-be gap turns rose but carries no text hidden under the card
- **AND** a hint in front of the card reads `Exit criteria open` and `Backlog has 1 unticked exit criterion.`
- **AND** Done carries `data-drop-refusal` and a no-drop cursor while it is hovered
- **AND** releasing leaves the card in Backlog and raises the existing move-blocked notice

#### Scenario: Repositioning stays allowed

- **WHEN** the same card is dragged within Backlog, backwards to an earlier stage, or its last criterion is ticked before dragging
- **THEN** the destination shows the ordinary gap with no refusal marker or blocked hint

#### Scenario: A group carries a blocked card

- **WHEN** a selection contains a card whose cell has an unticked criterion and the destination would leave that cell forward
- **THEN** the whole group's drop preview is refused with the hint in front of the card
