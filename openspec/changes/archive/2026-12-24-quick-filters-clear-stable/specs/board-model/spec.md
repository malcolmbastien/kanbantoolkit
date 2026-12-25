## ADDED Requirements

### Requirement: Clear filters keeps Filters steady and clears without a notice flash

On a wide board, the secondary-bar **Clear filters** control SHALL sit before the **Filters**
split control so showing or hiding it SHALL NOT move Filters, and an open **Quick filters** menu
SHALL stay anchored when a quick filter becomes active. Pressing **Clear filters** while that
menu is open SHALL clear the filters and close the menu without showing the floating **Filters
active** notice in between.

#### Scenario: Applying a quick filter while the menu is open

- **WHEN** a person opens the Quick filters menu and chooses a quick filter
- **THEN** **Clear filters** appears before **Filters**
- **AND** the Filters control and the open menu keep their positions

#### Scenario: Clearing from the bar while the menu is open

- **WHEN** a person presses **Clear filters** while the Quick filters menu is open
- **THEN** the menu stays open through mousedown and the floating notice does not appear
- **AND** the click clears the filters, closes the menu and keeps the notice hidden
- **AND** the Filters control stays in the same place
