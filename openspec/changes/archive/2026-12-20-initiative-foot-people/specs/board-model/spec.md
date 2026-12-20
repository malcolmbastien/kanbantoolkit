## ADDED Requirements

### Requirement: An initiative keeps its people in the foot beneath the progress reading

At **Summary** and **Full** detail an initiative card SHALL show its assigned people in the footer
band beneath the progress bar and percentage. When people are the only content in that footer, the
band SHALL still be drawn. People SHALL appear once, in the footer, and never on the progress row.
A regular card’s foot SHALL stay as it was.

#### Scenario: An initiative at Full

- **WHEN** an initiative card with people and a progress reading is shown at **Full**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: An initiative at Summary

- **WHEN** the same initiative is shown at **Summary**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: People are the only footer content

- **WHEN** an initiative has people but no due date, link, Done stamp or other footer content
- **THEN** the footer band is still drawn and holds the people
