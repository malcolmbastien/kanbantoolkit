## MODIFIED Requirements

### Requirement: Discovery columns contrast with the warm canvas

In the light theme, Discovery columns SHALL use surfaces #e9edf3 Ideas, #f8f1c7 Explore and #f5f5f4 Ready to commit, headers #cbd5e1, #fde047 and #e7e5e4, and dashed borders #94a3b8, #eab308 and #78716c against the warm #f4f2ed canvas. Header ink and controls SHALL meet the contrast floor. Delivery SHALL stay unchanged; in dark, Ideas and Explore keep their previous surfaces, headers and borders while Ready to commit uses the taupe #292524 header, #1c1917 surface and #a8a29e border and accent.

#### Scenario: Discovery columns on warm paper

- **WHEN** a Discovery board is drawn in the light theme
- **THEN** its three columns use the surfaces, headers and dashed borders for their family
- **AND** white cards and Delivery columns keep their existing colours

#### Scenario: Dark Discovery columns

- **WHEN** a Discovery board is drawn in the dark theme
- **THEN** Ideas and Explore keep their previous dark surfaces, headers and borders
- **AND** Ready to commit uses the taupe #292524 header, #1c1917 surface and #a8a29e border
