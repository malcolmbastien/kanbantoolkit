## MODIFIED Requirements

### Requirement: Board organization writes are whole documents

Category and label definitions SHALL be written through the vocabulary document with its revision,
validation and permissions; board assignments SHALL ride on the design document with its revision.
Vocabulary documents SHALL include General; stale writes SHALL be refused with 409. Unknown
categories read as General; unknown labels are ignored. Writes changing an archived board, its
design or cards SHALL be refused with `409 board_archived`; unarchive-only writes SHALL pass.

#### Scenario: Create a label and assign it

- **WHEN** a signed-in person creates a label and assigns it to a board
- **THEN** the vocabulary document carries the label and the design document carries the board assignment
- **AND** a reload shows the same label on the board

#### Scenario: Vocabulary arrives after the assignment

- **WHEN** a board design naming a new category or label reaches the server before the vocabulary document
- **THEN** the board's missing or unknown category is stored and read as General until the definition exists
- **AND** once the vocabulary lands the board reads with its category and labels

#### Scenario: General is required and archived boards refuse writes

- **WHEN** a vocabulary write omits General or tries to rename/delete it
- **THEN** the write is refused and nothing changes
- **WHEN** a design or item write targets an archived board
- **THEN** the server refuses it with `409 board_archived` and the stored board is unchanged
- **WHEN** the same design write only clears the archived flags
- **THEN** the write is accepted and the board becomes editable

#### Scenario: A stale organization write

- **WHEN** one person writes a vocabulary or design document based on an old revision
- **THEN** the write is refused with 409 and the stored document is unchanged
