## ADDED Requirements

### Requirement: Discovery columns contrast with the warm canvas

In the light theme, Discovery columns SHALL use deeper surfaces (#e9edf3 Ideas, #f8f1c7 Explore, #f8e4fb Ready to commit), 300-step headers (#cbd5e1, #fde047, #f0abfc) and 400/500-step dashed borders (#94a3b8, #eab308, #d946ef) against the warm #f4f2ed canvas. Header ink and controls SHALL meet the contrast floor. Delivery columns and the dark theme SHALL stay unchanged.

#### Scenario: Discovery columns on warm paper

- **WHEN** a Discovery board is drawn in the light theme
- **THEN** its three columns use the deeper fills, darker headers and stronger dashed borders
- **AND** white cards, stage accents and Delivery columns keep their existing colours

#### Scenario: Dark Discovery columns

- **WHEN** a Discovery board is drawn in the dark theme
- **THEN** its columns keep their previous dark surfaces, headers and borders
