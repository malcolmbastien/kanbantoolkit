## MODIFIED Requirements

### Requirement: Board settings keeps one size and separates Cards from Initiatives

The Board settings dialog SHALL keep the same width and height on every tab, capped by the viewport, with content scrolling inside. Team boards SHALL offer **General**, **Cards**, **Initiatives**, **Tags** and **Export**; program boards add **Boards** and omit Export; a portfolio offers only **General**. **Cards** holds card types and the default; **Initiatives** holds kinds and their creation form; **Export** holds the CSV download.

#### Scenario: Switching tabs keeps the window still

- **WHEN** a person switches Board settings between General, Cards, Initiatives, Tags and Export
- **THEN** the dialog’s width, height and position are unchanged

#### Scenario: Cards and Initiatives are separate sections

- **WHEN** a person opens the Cards tab
- **THEN** it lists card types and the default card type only
- **AND** the initiative kinds and **New initiative kind** are on the Initiatives tab

#### Scenario: Export has its own tab

- **WHEN** a person opens Board settings on a team board
- **THEN** **Export** is its own tab holding **Export CSV**
- **AND** the General tab holds the board’s identity, policy and template without export

#### Scenario: A portfolio keeps its two tabs

- **WHEN** a person opens Board settings on a portfolio
- **THEN** only General is offered
- **AND** no Boards tab or Linked workflows section is shown

### Requirement: Program boards link specific workflows

A program board SHALL link specific workflows from active candidate boards: a team board offers
its initiatives flow and every cards flow it carries, while another program board offers its
initiatives flow. A board may link several workflows from the same board, never the same workflow
twice, and the aggregation graph stays acyclic. Existing links to a board SHALL read as links to
that board's initiatives flow, and deleting a board or a linked flow SHALL remove its links.

#### Scenario: Choosing a team workflow

- **WHEN** a person links a team board's cards workflow to a program board
- **THEN** the link names that board and that cards flow
- **AND** the same board's initiatives flow remains separately linkable

#### Scenario: Duplicate and cyclic links

- **WHEN** a person tries to link the same workflow twice or link a board beneath its own descendant
- **THEN** the link is refused

#### Scenario: Removing linked work

- **WHEN** a linked flow or its board is removed
- **THEN** links to it are removed with it

## ADDED Requirements

### Requirement: Portfolio boards link no workflows and read only mapped initiatives

A portfolio board SHALL NOT link or store workflows; attempts to link one, including a portfolio
as a source, SHALL be refused. Its Board settings SHALL offer **General** only. Stale portfolio
links SHALL be dropped from legacy state, workspace imports and server reads. A portfolio's
initiative population SHALL be only the root initiatives mapped to an objective, wherever they
live.

#### Scenario: Portfolio settings and linking

- **WHEN** a person opens Board settings on a portfolio
- **THEN** General is the only tab and no Linked workflows section appears
- **WHEN** the store or domain tries to link a workflow to a portfolio
- **THEN** it is refused and the board keeps no links
- **WHEN** an old save or server row carries a portfolio workflow link
- **THEN** the link is ignored or removed

#### Scenario: Portfolio reads objective attributions only

- **WHEN** a root initiative is mapped to an objective
- **THEN** the portfolio reads it wherever it is placed
- **WHEN** a root initiative is unmapped, even on a board that was previously linked
- **THEN** the portfolio does not read it
