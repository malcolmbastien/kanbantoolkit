## ADDED Requirements

### Requirement: Warning chips are not clipped by their scrolling strip

The drawer's warning chip strip SHALL keep padding around its chips so each chip's ring, rounded
corners and full label height SHALL fit inside the scrollport. The padding SHALL NOT move the
chips out of line with the drawer fields or rewrap them.

#### Scenario: Reading the warning chips

- **WHEN** a person opens an initiative's Overview with warnings
- **THEN** every warning chip shows its complete ring and rounded ends
- **AND** the chips stay on one row inside the scrolling strip
