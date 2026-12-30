## MODIFIED Requirements

### Requirement: Board categories and labels are workspace vocabulary

Workspace vocabulary SHALL carry ordered `BoardCategory` (`id`, `name`) and `BoardLabel` (`id`,
`name`, `color`) lists. A board SHALL carry optional `boardCategoryId` (at most one) and `labelIds`
(many, deduped). A missing or unknown category SHALL read as **Uncategorized**; unknown label ids
SHALL be ignored. Deleting a category SHALL leave its boards Uncategorized; deleting a label SHALL
remove it from boards. Existing workspaces SHALL migrate to empty lists with every board
Uncategorized.

#### Scenario: Assigning and deleting

- **WHEN** a board is placed in Engineering and two labels, then Engineering is deleted
- **THEN** the board reads as Uncategorized while both labels remain
- **WHEN** one of those labels is deleted
- **THEN** the board no longer carries it and its other label remains

#### Scenario: Old state, export and import

- **WHEN** a workspace saved before categories and labels is loaded, exported or imported
- **THEN** it reads with empty category and label lists and its boards under Uncategorized
- **AND** current workspaces round-trip both lists and every board assignment

#### Scenario: Stale references

- **WHEN** a board names a category or label that no longer exists
- **THEN** the category reads as Uncategorized and the unknown label is ignored rather than breaking the board
