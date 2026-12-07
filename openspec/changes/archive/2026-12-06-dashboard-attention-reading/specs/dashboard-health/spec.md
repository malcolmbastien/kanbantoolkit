## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## ADDED Requirements

### Requirement: Staleness has one name

The dashboard SHALL use **Stale** for the condition wherever it names it: an initiative's health reason, the attention tile and the attention signal on a card or initiative. An age may follow the word. A card's plain age chip MAY still say how many days it has been in its lane without calling it Stale.

#### Scenario: The same condition in both columns

- **WHEN** an initiative is committed and nothing below it has moved for 54 days
- **THEN** its Health column reason reads **Stale 54d**
- **AND** the attention band calls the same signal **Stale**

#### Scenario: An age chip is not a second name

- **WHEN** a card shows `59d in lane`
- **THEN** that is read as its age
- **AND** the condition's name, where the dashboard names it, is still **Stale**

### Requirement: A coordination board's attention band filters its initiative table

When the attention population is the board's initiatives, the **Needs attention** band SHALL filter the Initiatives table and SHALL NOT repeat those initiatives in a second table. **All initiatives** SHALL clear the filter. The summary SHALL report the filtered count against the whole initiative set. When the attention population is cards, the band SHALL remain a separate review list of cards.

#### Scenario: A program dashboard

- **WHEN** a person opens a program board's dashboard and chooses **Blocked**
- **THEN** the Initiatives table narrows to the initiatives carrying that signal
- **AND** no second table lists the same initiatives
- **AND** the summary names the filtered count and the total initiatives

#### Scenario: The way back

- **WHEN** a person chooses **All initiatives**
- **THEN** the Initiatives table shows every initiative again

#### Scenario: A team dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** the attention band lists the cards it found
- **AND** the Initiatives table remains a separate reading
