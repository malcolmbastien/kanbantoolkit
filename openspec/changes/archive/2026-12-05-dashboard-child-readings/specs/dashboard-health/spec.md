## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## ADDED Requirements

### Requirement: The initiative cell does not repeat its children as pips

The dashboard's initiative column SHALL name the initiative and, when it has child initiatives, the number of those children. It SHALL NOT draw the child card pips; their progress is carried by **Work progress** and their issues by **Health**.

#### Scenario: An initiative has child cards

- **WHEN** a person reads the dashboard row of an initiative with cards and child initiatives below it
- **THEN** the initiative cell names the initiative and its child initiative count
- **AND** it draws no child card pips
- **AND** the Work progress and Health columns still carry those readings

### Requirement: A parent warning is visible on the card it names

When an initiative's health reading names a card, opening that card SHALL show the same reason under **From the parent initiative**, naming the initiative. The card SHALL NOT repeat a parent rule it already shows as its own warning. When several initiative ancestors raise the same rule for the card, the nearest one SHALL be named.

#### Scenario: A committed initiative has a Backlog card

- **WHEN** an initiative's health reading says a card below is still in Backlog while the initiative is committed
- **THEN** opening that Backlog card shows the same **N backlog** reason
- **AND** it names the parent initiative
- **AND** the parent's name is a way to open it

#### Scenario: The card already carries the rule

- **WHEN** a parent initiative and the card both report the same blocked, waiting, late-start or unowned reading
- **THEN** the card shows its own warning once
- **AND** the parent section does not repeat it
