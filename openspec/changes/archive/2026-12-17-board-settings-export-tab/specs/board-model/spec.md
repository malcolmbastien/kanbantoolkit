## MODIFIED Requirements

### Requirement: Board settings keeps one size and separates Cards from Initiatives

The Board settings dialog SHALL keep the same width and height on every tab, capped by the viewport, with content scrolling inside. Team boards SHALL offer **General**, **Cards**, **Initiatives**, **Tags** and **Export**; program boards add **Boards** and omit Export; a portfolio offers only **General** and **Boards**. **Cards** holds card types and the default; **Initiatives** holds kinds and their creation form; **Export** holds the CSV download.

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
- **THEN** only General and Boards are offered
