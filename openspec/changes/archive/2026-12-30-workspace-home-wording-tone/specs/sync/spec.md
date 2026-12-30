## MODIFIED Requirements

### Requirement: Board organization writes are whole documents

Category and label definitions SHALL be written through the workspace vocabulary document with its
revision, validation and per-list permissions; board category and label assignments SHALL be
written through the board design document with its revision. A stale write SHALL be refused with
409. Unknown references SHALL read safely as Uncategorized or be ignored, so vocabulary and design
may arrive in either order.

#### Scenario: Create a label and assign it

- **WHEN** a signed-in person creates a label and assigns it to a board
- **THEN** the vocabulary document carries the label and the design document carries the board assignment
- **AND** a reload shows the same label on the board

#### Scenario: Vocabulary arrives after the assignment

- **WHEN** a board design naming a new category or label reaches the server before the vocabulary document
- **THEN** the board is stored with the assignment and reads as Uncategorized until the definition exists
- **AND** once the vocabulary lands the board reads with its category and labels

#### Scenario: A stale organization write

- **WHEN** one person writes a vocabulary or design document based on an old revision
- **THEN** the write is refused with 409 and the stored document is unchanged
