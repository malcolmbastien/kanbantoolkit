## ADDED Requirements

### Requirement: The secondary bar's actions share one height

On a wide board secondary bar, **New card**, the workflow chooser, **New initiative**, **Edit
layout**, **Board settings** and **Save**/**Cancel** SHALL match the height of **Activity**,
**Connections** and **Filters**. The bar SHALL keep its one-row height and coarse-pointer
targets SHALL keep their tap floor.

#### Scenario: Reading the wide secondary bar

- **WHEN** a person opens a team board on a wide window
- **THEN** New card, New initiative, Edit layout and Board settings are the same height as Activity, Connections and Filters
- **AND** the workflow chooser beside New card matches them

#### Scenario: Editing the layout from the bar

- **WHEN** a person enters Edit layout
- **THEN** Save and Cancel are the same height as the other bar controls
