## MODIFIED Requirements

### Requirement: A parent warning is visible on the card it names

When an initiative's health reading names a card, opening that card SHALL show that reason from the card's point of view under **From the parent initiative**, naming the initiative. The card SHALL NOT repeat a parent rule it already shows as its own warning. When several initiative ancestors raise the same rule for the card, the nearest one SHALL be named.

#### Scenario: A committed initiative has a Backlog card

- **WHEN** an initiative's health reading says a card below is still in Backlog while the initiative is committed
- **THEN** opening that Backlog card shows it is still in Backlog while its initiative is committed, stated from the card's perspective
- **AND** it names the parent initiative
- **AND** the parent's name is a way to open it

#### Scenario: The card already carries the rule

- **WHEN** a parent initiative and the card both report the same blocked, waiting, late-start or unowned reading
- **THEN** the card shows its own warning once
- **AND** the parent section does not repeat it
