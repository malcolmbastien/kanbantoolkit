## REMOVED Requirements

### Requirement: The wide top bar's appearance control sits after Board settings

**Reason**: Board settings moved from the top bar into the board's secondary bar, so a top-bar control can no longer sit immediately to its right.

**Migration**: See the replacement requirement below: the appearance control stays in the top bar among its right-hand actions.

## ADDED Requirements

### Requirement: The wide top bar's appearance control sits with the top-bar actions

On a wide top bar, the appearance button SHALL sit among the right-hand actions, immediately to
the right of **Keyboard shortcuts** where that control is shown, and SHALL NOT move into the
board's secondary bar. Moving it SHALL NOT change the control's accessible name, cycling order,
remembered choice or narrow-bar **More** menu.

#### Scenario: A board's wide top bar

- **WHEN** a person opens a board on a wide screen
- **THEN** the appearance button sits immediately to the right of **Keyboard shortcuts**
- **AND** pressing it still steps through System, Light and Dark

#### Scenario: No Keyboard shortcuts control

- **WHEN** the wide top bar does not offer **Keyboard shortcuts**
- **THEN** the appearance button is still offered in the top bar's right-hand actions
