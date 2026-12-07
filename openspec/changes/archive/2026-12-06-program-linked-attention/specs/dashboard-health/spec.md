## REMOVED Requirements

### Requirement: A coordination board's attention band filters its initiative table

**Reason**: A program board now reads linked work in Needs attention; the portfolio-specific filter is restated below.

**Migration**: See **A portfolio dashboard's attention band filters its initiative table** and **A program dashboard separates tracked initiatives from linked attention**.

### Requirement: All warnings counts the initiatives that need attention

**Reason**: The name and population of the all tile now depend on the board type; the tile is restated for portfolio and program below.

**Migration**: See the portfolio and program requirements below.

## ADDED Requirements

### Requirement: A portfolio dashboard's attention band filters its initiative table

On a portfolio board, the Needs attention band SHALL filter the Initiatives table and SHALL NOT repeat those initiatives in a second table. It SHALL offer **All warnings**, which narrows the table to initiatives carrying any signal; toggling it off or clearing the filter SHALL restore every initiative. The summary SHALL report the filtered count against the whole initiative set.

#### Scenario: A portfolio dashboard opens

- **WHEN** a person opens a portfolio board's dashboard
- **THEN** the Initiatives table shows every initiative
- **AND** **All warnings** shows the number carrying at least one signal

#### Scenario: All warnings is selected

- **WHEN** a person chooses **All warnings**
- **THEN** the Initiatives table narrows to the initiatives carrying any signal
- **AND** the summary names the filtered count and the total initiatives

#### Scenario: The filter is cleared

- **WHEN** a person toggles **All warnings** off or chooses **Clear filter**
- **THEN** the Initiatives table shows every initiative again

### Requirement: A program dashboard separates tracked initiatives from linked attention

On a program board, the Initiatives table SHALL show the initiatives placed on that board. The Needs attention band SHALL list the initiatives from the boards the program links, excluding the program's own initiatives, archived work and finished work. Each linked row SHALL name the board that carries it, and opening the row SHALL open that board. The band SHALL offer **All linked** and the usual signal tiles.

#### Scenario: A program dashboard opens

- **WHEN** a person opens a program board's dashboard
- **THEN** the Initiatives table shows the program's own initiatives
- **AND** Needs attention lists initiatives from the linked boards
- **AND** the program's own initiatives do not appear in the linked list

#### Scenario: A linked row is opened

- **WHEN** a person opens a linked initiative from Needs attention
- **THEN** the row names its board
- **AND** the board that carries it opens with the initiative

#### Scenario: Nothing is linked or flagged

- **WHEN** a program has no linked initiatives carrying a signal
- **THEN** Needs attention says there is nothing to look at
- **AND** the program's Initiatives table is unchanged

### Requirement: A team dashboard's attention band lists cards

On a team board, the Needs attention band SHALL remain a separate review list of cards, and the Initiatives table SHALL remain a separate reading.

#### Scenario: A team dashboard opens

- **WHEN** a person opens a team board's dashboard
- **THEN** the attention band lists the cards it found
- **AND** the Initiatives table remains a separate reading
