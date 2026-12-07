## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## MODIFIED Requirements

### Requirement: A coordination board's attention band filters its initiative table

When the attention population is the board's initiatives, the **Needs attention** band SHALL filter the Initiatives table and SHALL NOT repeat those initiatives in a second table. The summary SHALL report the filtered count against the whole initiative set. When the attention population is cards, the band SHALL remain a separate review list of cards.

#### Scenario: A program dashboard

- **WHEN** a person opens a program board's dashboard and chooses **Blocked**
- **THEN** the Initiatives table narrows to the initiatives carrying that signal
- **AND** no second table lists the same initiatives
- **AND** the summary names the filtered count and the total initiatives

#### Scenario: The way back

- **WHEN** a person toggles **All warnings** off or chooses **Clear filter**
- **THEN** the Initiatives table shows every initiative again

#### Scenario: A team dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** the attention band lists the cards it found
- **AND** the Initiatives table remains a separate reading

## ADDED Requirements

### Requirement: All warnings counts the initiatives that need attention

The coordination board's all-warnings tile SHALL be named **All warnings** and SHALL count the initiatives carrying at least one attention signal. The unfiltered table SHALL show every initiative; selecting **All warnings** SHALL narrow it to the initiatives with a signal.

#### Scenario: A coordination dashboard opens

- **WHEN** a person opens a program or portfolio board's dashboard
- **THEN** the Initiatives table shows every initiative
- **AND** **All warnings** shows the number carrying at least one signal

#### Scenario: All warnings is selected

- **WHEN** a person chooses **All warnings**
- **THEN** the Initiatives table narrows to the initiatives carrying any signal
- **AND** the summary names the filtered count and the total initiatives
