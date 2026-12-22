## MODIFIED Requirements

### Requirement: Overview puts Priority and Type on one row

The card drawer's **Overview** properties SHALL place **Priority** and **Type** side by side in
one row, each occupying one column of the two-column field grid. On an initiative, **Status** SHALL
span the row and **Priority** SHALL share the next row with **Kind** in the same two columns. Both
controls SHALL fit inside their column without overflowing the drawer or the properties card.

#### Scenario: A card in the Overview drawer

- **WHEN** a person opens a card in the side drawer on Overview
- **THEN** Priority and Type sit on the same row beneath Status and Column
- **AND** Priority is in the left column and Type in the right
- **AND** both controls stay inside the properties card

#### Scenario: An archived card

- **WHEN** an archived card is read on Overview without a Column control
- **THEN** its Status takes the full row and Priority and Type share the next row

#### Scenario: An initiative in the Overview drawer

- **WHEN** a person opens an initiative in the side drawer on Overview
- **THEN** its Status takes the full row
- **AND** Priority sits in the left column and Kind in the right on the next row
- **AND** Parent follows that row
