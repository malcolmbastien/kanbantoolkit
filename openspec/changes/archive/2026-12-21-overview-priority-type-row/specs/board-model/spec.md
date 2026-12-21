## ADDED Requirements

### Requirement: Overview puts Priority and Type on one row

The card drawer's **Overview** properties SHALL place **Priority** and **Type** side by side in
one row, each occupying one column of the two-column field grid. Both controls SHALL fit inside
their column without overflowing the drawer or the properties card.

#### Scenario: A card in the Overview drawer

- **WHEN** a person opens a card in the side drawer on Overview
- **THEN** Priority and Type sit on the same row beneath Status and Column
- **AND** Priority is in the left column and Type in the right
- **AND** both controls stay inside the properties card

#### Scenario: An archived card

- **WHEN** an archived card is read on Overview without a Column control
- **THEN** its Status takes the full row and Priority and Type share the next row
