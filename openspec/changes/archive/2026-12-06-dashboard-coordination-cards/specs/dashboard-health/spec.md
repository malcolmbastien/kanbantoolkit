## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## ADDED Requirements

### Requirement: A coordination dashboard does not read a cards flow

A program or portfolio dashboard SHALL NOT render the Time in column card columns, even when an empty cards flow exists in the data. It SHALL say where the cards live. A team dashboard SHALL keep its card-column reading, including empty columns.

#### Scenario: A program dashboard

- **WHEN** a person opens a program board's dashboard
- **THEN** it does not show the Time in column card columns
- **AND** it says the cards live on the team boards the program links

#### Scenario: A portfolio dashboard

- **WHEN** a person opens a portfolio board's dashboard
- **THEN** it does not show the Time in column card columns
- **AND** it says the cards live on the team boards beneath it

#### Scenario: A team dashboard

- **WHEN** a person opens a team board's dashboard
- **THEN** its Time in column section still shows the cards-per-column reading
- **AND** an empty column is a real zero
