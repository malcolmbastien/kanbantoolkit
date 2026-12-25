## ADDED Requirements

### Requirement: The Details summary shows the date beside a relative due reading

In the card drawer's collapsed **Details** summary, the **Due** fact SHALL show the absolute due
date alongside its due chip whenever the chip reads a relative day — overdue, due today or due in
N days. A chip that already names the date SHALL NOT be paired with a duplicate. An overdue card
SHALL show both the date and how many days overdue it is.

#### Scenario: An overdue card in the summary

- **WHEN** a card's due date has passed and its Details summary is collapsed
- **THEN** the Due fact shows the date and the chip saying how many days overdue it is

#### Scenario: A due-soon card in the summary

- **WHEN** the due chip reads Due today or Due in N days
- **THEN** the Due fact also shows the absolute due date

#### Scenario: A later due date in the summary

- **WHEN** the due chip already reads Due followed by the date
- **THEN** no second date is shown beside it
