## ADDED Requirements

### Requirement: The wide card menu has no Select command

On a wide window the card context menu SHALL NOT offer **Select**. Shift-click SHALL remain the
gesture that starts a card multi-selection, and the touch menu sheet SHALL keep **Select** because
a finger has no Shift. The menu SHALL otherwise keep its actions unchanged, and the bulk actions
for an active selection SHALL stay the same.

#### Scenario: Opening the wide card menu

- **WHEN** a person opens a card's context menu on a wide window
- **THEN** the menu does not list Select
- **AND** Shift-clicking the card starts a selection and shows the bulk bar

#### Scenario: The touch menu sheet keeps Select

- **WHEN** a person opens a card's menu sheet on a phone
- **THEN** the sheet offers Select and choosing it starts a selection with that card
