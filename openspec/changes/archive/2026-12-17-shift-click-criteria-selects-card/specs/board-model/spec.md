## ADDED Requirements

### Requirement: Shift-clicking a criterion selects its card

Shift-clicking an exit-criteria row on a Full card SHALL start or extend the card's
multi-selection and SHALL NOT change the criterion. A plain click SHALL still tick or untick the
criterion without opening or dragging the card.

#### Scenario: Shift-click on a criterion row

- **WHEN** a person shift-clicks an unticked criterion on a Full card
- **THEN** the card joins the multi-selection and the criterion stays unticked
- **AND** the card drawer does not open

#### Scenario: Plain click still ticks

- **WHEN** a person clicks the criterion without Shift
- **THEN** the criterion toggles and the card is not selected
