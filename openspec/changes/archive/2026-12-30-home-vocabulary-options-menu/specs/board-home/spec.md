## MODIFIED Requirements

### Requirement: Categories organize boards by org structure

The rail SHALL list Categories with General first, then workspace categories in creation order,
each with a live count and no archived or edit icons. General is unchanged and undeletable,
holding uncategorized boards. Each board has one category; deleting another moves its boards to
General. Selecting a category shows its live boards and names the title. Authorized people create
categories from the rail and rename or delete a non-General category from its selected view.

#### Scenario: General is built in

- **WHEN** a person opens Workspace Home or an empty workspace
- **THEN** General is the first category and has no rename or delete controls or options menu in its view or the rail
- **AND** boards without another category are counted under General

#### Scenario: Filter by category and delete one

- **WHEN** a person selects a category
- **THEN** the title names that category and the cards show that category's live boards
- **WHEN** an authorized person selects a non-General category and uses Delete from its options menu
- **THEN** its boards appear under General and no remove-loss confirmation removes the boards

#### Scenario: Category controls live in the category view

- **WHEN** an authorized person selects a non-General category
- **THEN** one subtle options button sits beside the title and Rename/Delete are not visible as separate buttons in the view or the rail
- **AND** opening the options menu shows Rename and Delete
- **AND** Rename opens an inline form that saves the new name and updates the view title

#### Scenario: Every category can browse its archived boards

- **WHEN** a person selects a category, including General, and presses the Archived button on the type-filter row
- **THEN** only archived boards for that category are listed
- **AND** unarchiving one moves it back to the category's live boards

### Requirement: Labels add cross-team context

The rail SHALL list Labels with a colour dot and board count in the same aligned column as
categories, with no edit or delete icons; a board MAY carry any number of labels. Selecting a
label SHALL show its tagged boards, replace the title with its name and replace any other
selection — labels never multi-select. Deleting a label removes it from boards. Authorized people
create labels from the rail and edit or delete a selected label from its selected view.

#### Scenario: Combining labels with a category

- **WHEN** a person selects a label while a category is selected
- **THEN** the label selection replaces the category, the title names the label and only boards tagged with it remain
- **AND** choosing a second label replaces the first label rather than selecting both

#### Scenario: Label controls live in the label view

- **WHEN** an authorized person selects a label
- **THEN** one subtle options button sits beside the title and Edit/Delete are not visible as separate buttons in the view or the rail
- **AND** opening the options menu shows Edit and Delete
- **AND** Edit opens an inline form for the label's name and colour that saves back to the label view
