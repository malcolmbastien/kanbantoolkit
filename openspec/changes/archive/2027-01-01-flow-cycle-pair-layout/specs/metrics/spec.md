## ADDED Requirements

### Requirement: Stage cycle time and Cycle time distribution share a balanced row

Stage cycle time SHALL present its two delivery-stage rows with a shared day axis and an overall
cycle-time footer anchored at the bottom of its card. Cycle time distribution SHALL keep its
explanatory sentence and bucket table behind a **Details** disclosure so the two panels share one
row height without leaving a blank area below the two stage rows.

#### Scenario: Opening the Cycle time section

- **WHEN** a person opens the Flow Cycle time section on a wide window
- **THEN** Stage cycle time and Cycle time distribution sit top-aligned at the same height
- **AND** Stage cycle time shows its shared day axis and overall cycle footer below the two rows
- **AND** Cycle time distribution shows its histogram without an expanded bucket table

#### Scenario: Revealing the distribution details

- **WHEN** the person opens the **Details** disclosure on Cycle time distribution
- **THEN** the explanation and bucket table are shown inside the panel
- **AND** the panel's info control still reveals the same explanation

#### Scenario: Two stage rows still fill their card

- **WHEN** Stage cycle time reports only Committed and In Progress
- **THEN** its axis and overall footer anchor the bottom of the card
- **AND** no large empty area is left beneath the stage rows
