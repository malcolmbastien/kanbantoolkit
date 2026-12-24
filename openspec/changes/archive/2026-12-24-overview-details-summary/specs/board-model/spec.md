## ADDED Requirements

### Requirement: Overview opens with a collapsed Details summary

The card drawer's **Overview** SHALL open with its properties folded into a native **Details**
disclosure above Description, Sub-tasks, Exit criteria and Files. The disclosure SHALL read
**Expand** when closed and **Collapse** when open, and keep one width for both labels. The blocked
callout and warning sections SHALL stay above the Details card.

#### Scenario: A card opened on Overview

- **WHEN** a person opens a card in the side drawer on Overview
- **THEN** the Details summary is visible and the full properties fields are hidden
- **AND** Description and the work sections follow directly below the Details card

#### Scenario: An initiative and an archived card

- **WHEN** an initiative or archived card is read on Overview
- **THEN** its summary is collapsed by default with the same control

### Requirement: The Details summary shows populated facts only

The collapsed summary SHALL show **Status & column** (or **Status** where there is no column),
**Priority**, **Parent** and **People**, and SHALL add **Tags**, **Target window**, **Due**,
**External link** and **Created by** when those facts have values. Empty optional fields SHALL stay
in the expanded properties grid rather than appearing in the summary.

#### Scenario: A card with summary facts

- **WHEN** a card has status, priority, a parent, people, tags, dates, a link or a creator
- **THEN** each populated fact appears in the summary with its label and value
- **WHEN** an optional fact is cleared
- **THEN** its summary row disappears while the field remains in the expanded properties grid

### Requirement: The Details control expands the existing properties in place

Activating the Details summary SHALL reveal the existing properties fields beneath the summary and
activate again to hide them. The fields SHALL keep their existing controls, order, validation,
disabled states and values.

#### Scenario: Expanding and collapsing the fields

- **WHEN** the person activates the Details summary
- **THEN** the control reads Collapse and the full properties fields are visible beneath the summary
- **AND** activating it again hides the fields and restores Expand
- **AND** the toggle keeps the same width and height across both labels

## MODIFIED Requirements

### Requirement: Overview puts Priority and Type on one row

When the Overview **Details** are expanded, the card drawer's properties SHALL place **Priority**
and **Type** side by side in one row, each occupying one column of the two-column field grid. On an
initiative, **Status** SHALL span the row and **Priority** SHALL share the next row with **Kind**
in the same two columns. Both controls SHALL fit inside their column without overflowing the
drawer or the properties card.

#### Scenario: A card in the Overview drawer

- **WHEN** a person opens a card in the side drawer on Overview and expands Details
- **THEN** Priority and Type sit on the same row beneath Status and Column
- **AND** Priority is in the left column and Type in the right
- **AND** both controls stay inside the properties card

#### Scenario: An archived card

- **WHEN** an archived card is read on Overview and Details is expanded
- **THEN** its Status takes the full row and Priority and Type share the next row

#### Scenario: An initiative in the Overview drawer

- **WHEN** a person opens an initiative in the side drawer on Overview and expands Details
- **THEN** its Status takes the full row
- **AND** Priority sits in the left column and Kind in the right on the next row
- **AND** Parent follows that row

### Requirement: The Due row fills both columns beneath the target window

In the card drawer's **Overview** expanded properties, **Target start** and **Target end** SHALL
be separate labelled fields side by side on one two-column row. No combined **Target dates** label
SHALL stand in their place. The next row SHALL span both columns: **Due**'s label and explanation
SHALL fill the left column while its date field and due-soon or overdue chip sit in the right
column directly beneath **Target end**. On a phone the Due row SHALL stack its left and right parts
full width.

#### Scenario: An item with a target window and an overdue due date

- **WHEN** a person expands Details for an item with target start, target end and an overdue due date
- **THEN** Target start and Target end sit side by side on the first row
- **AND** on the next row the Due label and explanation fill the left column
- **AND** the due date sits in the right column beneath Target end
- **AND** the overdue chip sits beneath the date in that right column

#### Scenario: An item without a due date

- **WHEN** a person expands Details for an item that has target dates and no due date
- **THEN** the empty Due date still sits in the right column beneath Target end
- **AND** the left column still carries the Due label and explanation

#### Scenario: A phone

- **WHEN** a person opens the Overview drawer on a phone and expands Details
- **THEN** the Due row stacks the label and explanation above the full-width date field
