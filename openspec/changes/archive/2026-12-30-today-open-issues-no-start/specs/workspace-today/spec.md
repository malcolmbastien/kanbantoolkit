## REMOVED Requirements

### Requirement: My work review table shows planned start dates

**Reason**: Today no longer shows planned start dates; the Start column is removed while row order remains by planned start.

**Migration**: See **Today omits the Start column**.

### Requirement: Today's pulse filters My work

**Reason**: The base tile is now named **Open issues** rather than **All issues**; the filter behavior is restated under the new name.

**Migration**: See **Today's pulse filters My work with Open issues**.

## ADDED Requirements

### Requirement: Today omits the Start column

The **My work** and **Watched cards** tables SHALL NOT show a **Start** column or any row's planned
start date. **My work** SHALL show Item, Priority, Status, Due, Signals and Open; **Watched cards**
SHALL show Card, Board, Column, Due and Following. Open My work rows SHALL remain ordered by
planned start date with undated work last.

#### Scenario: My work columns

- **WHEN** the current person opens Today and has assigned work
- **THEN** My work shows Item, Priority, Status, Due, Signals and Open
- **AND** no Start column or planned-start value is drawn

#### Scenario: Watched cards columns

- **WHEN** a watched card appears in the Watched cards table
- **THEN** the table shows Card, Board, Column, Due and Following
- **AND** no Start column or planned-start value is drawn

### Requirement: Today's pulse filters My work with Open issues

My work SHALL lead its tiles with an **Open issues** button counting every open assigned issue and
pressed when no signal filter is active, then four signal cards (**High Priority**, **Due this
week**, **Overdue**, **Blocked**) with a pressed state. Choosing a signal SHALL filter the table
and show **Clear filter**; choosing the signal again, **Clear filter**, or **Open issues** SHALL
restore the full list, and a signal count SHALL equal its filtered list length.

#### Scenario: Filtering from a pulse card narrows the table

- **WHEN** a person chooses **High Priority** above My work
- **THEN** the card is marked pressed and My work lists only urgent and high priority open work
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: Clearing the filter restores open work

- **WHEN** the person presses **Clear filter** or chooses the active pulse card again
- **THEN** the full open-work table returns, ordered by planned start
- **AND** no filter is marked pressed

#### Scenario: Open issues returns to the full list

- **WHEN** a signal filter is active and the person presses **Open issues**
- **THEN** the full open-work table returns and **Open issues** is marked pressed
- **AND** the signal card is no longer pressed

## MODIFIED Requirements

### Requirement: Today lists watched cards in a manageable table

Today SHALL render a **Watched cards** table listing every watched item with its card, board,
column and due date where known. Choosing a card SHALL open it on its board. Each row SHALL offer
**Stop watching**, which removes it from the watch list. A missing card SHALL still be removable,
and an empty list SHALL say how to watch a card.

#### Scenario: A watched card appears in the table

- **WHEN** a person watches a card and opens Today
- **THEN** the Watched cards table lists the card with its board, column and due context
- **AND** its **Stop watching** button removes it from the table

#### Scenario: No watched cards

- **WHEN** nobody has watched any cards
- **THEN** the Watched cards section explains how to add a card


### Requirement: My work shows four signal tiles above a review table

Today's **My work** section SHALL present **Open issues** followed by **High Priority**, **Due this
week**, **Overdue** and **Blocked** as a row of count tiles, followed by an **Items to review**
summary strip and a table of assigned work. It SHALL NOT draw an Upcoming, Overdue or Completed
tab row. Choosing a tile SHALL narrow the table.

#### Scenario: The four-signal review table

- **WHEN** the current person has assigned work and opens Today
- **THEN** My work shows Open issues followed by exactly the four signal tiles above an Items to review table
- **AND** no signals beyond those four are offered
- **AND** no Upcoming, Overdue or Completed tab row is drawn

#### Scenario: A signal narrows the table

- **WHEN** a person chooses **Overdue**
- **THEN** the table shows only assigned overdue work, with **Overdue** badges
- **AND** no tab row is drawn

### Requirement: The My work review table names each item's facts

Each row in the My work table SHALL show the item's type, title and board, priority, column with its
stage colour, due date, signal badges and an **Open** control. Signal badges SHALL be limited to
**Blocked**, **Overdue** and **Due this week**.

#### Scenario: Table facts

- **WHEN** the current person has assigned work and opens Today
- **THEN** each row names its priority, column, due date and any of the three signal badges

#### Scenario: Open from the table

- **WHEN** a person chooses an item or its Open control
- **THEN** the item opens in the drawer on Today, or on its board for Open

### Requirement: Today's chrome stays concise

Today's header SHALL show the date alone, without a tagline. The **My work** heading SHALL say
only **Your assigned work across boards**, and the default review summary SHALL say **Open issues ·
N items** without naming the planned-start order. Empty **Watched cards** and **Watched updates**
sections SHALL say only **Watch a card from its Overview panel** and **Watch a card or
initiative**, with no trailing explanation.

#### Scenario: Opening Today

- **WHEN** a person opens Today with no watches
- **THEN** the header shows the date without the one-reading tagline
- **AND** the My work heading omits the signal instruction
- **AND** the default summary omits "by planned start"
- **AND** the watched empty states omit their trailing explanation sentences

### Requirement: Today wears the shared workspace shell

Today SHALL sit inside the shared workspace rail with Today current. Recent boards SHALL use the
shared board-kind badges in a compact three-column grid. The My work pulse SHALL render as five
tinted reading cells above the review table, and Watched cards and Watched updates SHALL stay in
the two-column layout.

#### Scenario: Reading Today beside the rail

- **WHEN** a person opens Today
- **THEN** the rail is visible with Today marked as current
- **AND** each Recent boards entry carries a separate Team, Program or Portfolio kind badge

#### Scenario: The pulse reads as cells

- **WHEN** the current person has assigned work
- **THEN** Open issues, High Priority, Due this week, Overdue and Blocked are shown as five compact reading cells
- **AND** choosing a cell still narrows the Items to review table

### Requirement: Today's rail entry counts assigned work

The Today entry in the workspace rail SHALL show the current person's count of open assigned issues
and a second red count of those that are overdue or blocked. Both SHALL derive from the same
assigned work Today's My work table shows, and the red count SHALL be omitted when none exist.

#### Scenario: Today's rail counts agree with My work

- **WHEN** a person with assigned open work opens the workspace
- **THEN** the Today rail entry shows the same open-issues count as the Open issues cell
- **AND** a red number shows how many of those issues are overdue or blocked
