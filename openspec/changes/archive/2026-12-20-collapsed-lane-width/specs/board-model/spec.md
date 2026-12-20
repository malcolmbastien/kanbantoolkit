## ADDED Requirements

### Requirement: A folded column or subcolumn releases its width to its parent

At Compact, Summary and Full detail, a folded column or subcolumn SHALL count only its rail in its
parent’s width, not a leaf column’s share. The parent column SHALL narrow to its open leaves plus
the folded rails, and the freed width SHALL go to the other columns. When every cell is folded,
the column SHALL keep its rails and its header without a leaf share. Expanding SHALL restore the
width.

#### Scenario: Folding a sub-column

- **WHEN** a person folds one subcolumn of a top-level column split into two side-by-side leaves
- **THEN** the folded subcolumn is a narrow rail
- **AND** the parent column narrows to one open leaf plus the rail
- **AND** the other top-level columns take the freed width

#### Scenario: Folding every sub-column

- **WHEN** every subcolumn of a split column is folded
- **THEN** the parent column keeps only its rails and enough width for its header
- **AND** it takes no leaf share of the row

#### Scenario: Expanding a sub-column

- **WHEN** the person expands a folded subcolumn
- **THEN** its leaf share returns and the parent column widens again

#### Scenario: Mini on a wide window

- **WHEN** a person folds a cell inside a split column at Mini on a wide window
- **THEN** the four top-level stage columns keep their equal shares
- **AND** the open cells inside the split column take the folded cell’s room

### Requirement: A folded row does not set its parent’s width

At Compact, Summary and Full detail, a folded row SHALL NOT set its parent’s width; the widest
open row SHALL. Expanding the row SHALL make it count again.

#### Scenario: Folding the widest row

- **WHEN** one row of a rows split is folded
- **THEN** its parent’s width follows the widest row that is still open
- **AND** the folded row does not hold the parent at its former width

#### Scenario: Expanding a folded row

- **WHEN** the person expands the folded row
- **THEN** its width counts again
