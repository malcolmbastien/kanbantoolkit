## ADDED Requirements

### Requirement: A warning that points at one item names it

A card warning that points at one item SHALL name that item in its reason instead of giving only
a count. A card waiting on one open dependency SHALL say `Waits on “<title>” — not done yet`; a
single late sub-task SHALL name that sub-task's text. Several items SHALL keep count wording and
name the items where the reason lists them.

#### Scenario: A card waits on one dependency

- **WHEN** a card waits on one open card called Lakehouse ingest pipeline
- **THEN** its waiting warning reason reads `Waits on “Lakehouse ingest pipeline” — not done yet`
- **AND** its warning label still reads **Waiting on**

#### Scenario: A single late sub-task

- **WHEN** one open sub-task on a card is past its due date
- **THEN** the late sub-task warning reason names that sub-task's text

#### Scenario: Several dependencies

- **WHEN** a card waits on two open items
- **THEN** the warning reason keeps the count and lists the two titles
