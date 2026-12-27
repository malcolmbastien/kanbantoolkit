## MODIFIED Requirements

### Requirement: Initiative warnings read separately from connected issue warnings

The expanded warning rollup SHALL split findings into **Initiative warnings** for warnings on the
initiative itself, **Work below with warnings** for specific connected cards, and **General
warnings** for subtree findings that name no issue. Each section SHALL appear only when it has
findings, and the row's warning count SHALL sum all three. All three headings SHALL use the same
normal-case body-size bold style.

#### Scenario: An initiative with its own warning and connected issues

- **WHEN** an initiative has both an own warning and specific connected issues
- **THEN** Initiative warnings shows the own warning above Work below with warnings
- **AND** the own warning is not repeated in the connected issue list
- **AND** the row's warning count matches all findings shown

#### Scenario: Reading a whole-subtree finding

- **WHEN** a person expands an initiative whose only remaining finding names no specific issue
- **THEN** **General warnings** shows the finding as a summary line
- **AND** its heading is normal case at the same body size as the other warning headings

### Requirement: Work below with warnings rows align and stay compact

Expanded **Work below with warnings** rows SHALL align warning labels, issue titles, board origins
and **Open in board** links in columns independent of warning count, and stay compact. At container
widths of at least 56rem the board-origin column SHALL align with the larger table's board-origin
column and carry the same board icon, and **Open in board** SHALL end at the right edge. Headings
and issue titles SHALL be body size; chips, origins and action links SHALL be meta size.

#### Scenario: Reading several warning issue rows

- **WHEN** a person expands an initiative whose issues carry different numbers of warning labels
- **THEN** issue titles share a left edge, the board origin column matches the mapped initiative table's board-origin column, and Open in board links end at the same right edge
- **AND** each issue row stays one compact line

#### Scenario: Reading the warning card type

- **WHEN** a person reads the expanded Work below with warnings card
- **THEN** issue titles and headings read at body size, and chips, origins and action links read at meta size
