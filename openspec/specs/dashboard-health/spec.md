# dashboard-health Specification

## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## Requirements

### Requirement: The dashboard reads the same initiatives as the board

The dashboard SHALL list the board's initiatives from the same population and rollup the initiatives flow uses. A portfolio SHALL read the outcomes in its remit plus those mapped to its objectives.

#### Scenario: A team board dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** every initiative on that board appears once
- **AND** its progress comes from the work below it

#### Scenario: A portfolio dashboard

- **WHEN** a person opens a portfolio dashboard
- **THEN** it reads the outcomes in its remit
- **AND** does not invent a second population of cards

### Requirement: Status is the derived stage

The dashboard's Status column SHALL show the initiative's derived section. It SHALL NOT be editable there.

#### Scenario: Work moves below an initiative

- **WHEN** the work below an initiative moves from Not Started to In Progress
- **THEN** its dashboard status changes without a status edit

### Requirement: Health separates the level from its reasons

The Health column SHALL show Watch, At risk or On track as the high-level status. Individual rules SHALL appear as specific reasons beneath it, not as peer-level status badges.

#### Scenario: An initiative is at risk

- **WHEN** an initiative has blocked or waiting work below it
- **THEN** its health level reads At risk
- **AND** the blocked or waiting reason is named beneath that level

#### Scenario: An initiative is healthy

- **WHEN** no health rule fires
- **THEN** its health level reads On track
- **AND** no warning reasons are invented

### Requirement: Attention signals are actionable filters

The dashboard's attention tiles SHALL count the signals on the board's work and narrow the review list to the items carrying one.

#### Scenario: Blocked work is selected

- **WHEN** a person selects the Blocked tile
- **THEN** the review list shows the items carrying that signal
- **AND** All issues returns to the whole list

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
