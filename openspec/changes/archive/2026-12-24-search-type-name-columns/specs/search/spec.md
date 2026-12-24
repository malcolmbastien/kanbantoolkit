## ADDED Requirements

### Requirement: The Search results table splits Type and Name

On a wide window the board Search view's results table SHALL give each row a separate **Type**
column for the type badge and **Name** column for the title, **Blocked** badge and match excerpt,
so every title starts at the same left edge whatever the type label's width. The table SHALL NOT
mix the badge and title in one **Item** column. On a phone the row list keeps its title and
metadata layout.

#### Scenario: Reading the results table

- **WHEN** a person opens the board Search view on a wide window
- **THEN** the table headers are **Type**, **Name**, **Status**, **People**, **Priority**, **Due**, **Created** and **Tags**
- **AND** type badges line up in the Type column and every title begins at the same left edge in the Name column
- **AND** a match excerpt sits beneath the title in the Name column

#### Scenario: Rows with different type labels

- **WHEN** rows show labels of different widths such as **Bug**, **User Story** and **Initiative**
- **THEN** their titles still start at the same horizontal position
- **AND** clicking a title still opens that card
