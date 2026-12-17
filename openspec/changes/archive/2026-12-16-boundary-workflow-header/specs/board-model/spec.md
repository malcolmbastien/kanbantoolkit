## ADDED Requirements

### Requirement: The external-dependencies workflow wears a distinct header

The **Dependencies from other boards** workflow header SHALL wear its own warm amber background
and border, distinct from every board flow header's neutral shelf, in both themes. It SHALL keep
its heading, fold control, sticky shelf and **Not filtered** badge. The surface SHALL change no
placement, count, filter, rollup or metric.

#### Scenario: The boundary header reads apart

- **WHEN** a board renders its cards flow and the **Dependencies from other boards** workflow
- **THEN** the boundary header's background is amber and differs from the cards flow header's
  background
- **AND** its heading and fold control still work

#### Scenario: The workflow is still a lens

- **WHEN** the boundary header is drawn in the dark theme
- **THEN** it keeps a warm, distinct ground and readable heading
- **AND** the external workflow remains read-only and changes no board counts
