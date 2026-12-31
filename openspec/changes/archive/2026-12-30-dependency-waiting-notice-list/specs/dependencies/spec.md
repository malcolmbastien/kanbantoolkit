## ADDED Requirements

### Requirement: Overview lists a card's open dependencies as rows

A card's **Waiting on** warning on **Overview** SHALL list its open dependency items as a vertical
list of selectable rows instead of inline quoted titles. Each row SHALL name the dependency item and
show its stage, plus a rose **Blocked** badge and blocker reason in its title when the linked item
is blocked. Selecting a row SHALL open that item through the drawer's normal dependency-row path.

#### Scenario: Card waits on multiple items

- **WHEN** a person opens Overview for a card waiting on two open items
- **THEN** its Waiting on warning shows both items as separate list rows
- **AND** each row shows the item's stage

#### Scenario: A dependency item is blocked

- **WHEN** one of the open dependency items is marked blocked with a reason
- **THEN** its row carries a rose Blocked badge and the reason in its title
- **AND** unblocked dependency rows show no Blocked badge

#### Scenario: Opening a listed dependency

- **WHEN** a person selects a dependency row in the warning list
- **THEN** the drawer opens that dependency item through the normal dependency path

### Requirement: Relationships shows a blocked-dependency notice above Depends on

In the side drawer's **Relationships** tab, the **Depends on** group SHALL show a rose notice above
its rows whenever one or more linked dependency items are marked blocked. The notice SHALL list only
those blocked dependency items as selectable rows with title, stage, a rose **Blocked** badge and the
reason in the row title. When no dependency item is blocked, no notice SHALL be drawn and the normal
dependency rows remain readable.

#### Scenario: A dependency item is blocked

- **WHEN** a person opens Relationships for a card with one blocked dependency item
- **THEN** a blocked-dependency notice appears above the Depends on rows
- **AND** it lists the blocked item with a rose Blocked badge and the reason in its title
- **AND** the unblocked dependency remains a normal Depends on row outside the notice

#### Scenario: No dependency item is blocked

- **WHEN** a card's dependency items are open or done but none is marked blocked
- **THEN** the Relationships Depends on section draws no blocked-dependency notice
- **AND** the dependency links remain readable in the drawer
