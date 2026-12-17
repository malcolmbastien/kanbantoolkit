## ADDED Requirements

### Requirement: The wide top bar's appearance control sits after Board settings

On a wide top bar, the appearance button SHALL sit immediately to the right of **Board settings**
when that control is offered. Where **Board settings** is not offered, the appearance button SHALL
keep its place among the bar's right-hand actions. Moving it SHALL NOT change the control's
accessible name, cycling order, remembered choice or narrow-bar **More** menu.

#### Scenario: A board's wide top bar

- **WHEN** a person opens a board on a wide screen
- **THEN** the appearance button sits to the right of **Board settings**
- **AND** pressing it still steps through System, Light and Dark

#### Scenario: No Board settings control

- **WHEN** the wide top bar does not offer **Board settings**, such as in **Edit layout** or on
  workspace home
- **THEN** the appearance button is still offered at the right-hand actions
