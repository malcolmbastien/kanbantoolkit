## ADDED Requirements

### Requirement: An Overdue warning names the item it is about

An Overdue warning's reason SHALL name the current item: **This initiative's due date (date) has
passed** on an initiative and **This card's due date (date) has passed** on a card. The same
wording SHALL be used in the drawer, dashboard health and attention readings and My work signals;
it SHALL NOT say "Its due date".

#### Scenario: An overdue initiative

- **WHEN** a person opens the warnings of an overdue initiative or reads its dashboard Health
- **THEN** the Overdue reason reads `This initiative's due date (date) has passed`

#### Scenario: An overdue card

- **WHEN** an overdue card's warning or My work signal explains itself
- **THEN** the reason reads `This card's due date (date) has passed`
