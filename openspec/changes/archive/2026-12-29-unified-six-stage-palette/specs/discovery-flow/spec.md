## MODIFIED Requirements

### Requirement: Discovery columns contrast with the warm canvas

In the light theme, Discovery columns SHALL use surfaces `#faf5ff` Ideas (violet/plum), `#fffbeb`
Explore (amber/gold) and `#f5f5f4` Ready to commit (warm taupe), headers `#e9d5ff`, `#fde68a` and
`#e7e5e4`, and dashed borders `#a855f7`, `#f59e0b` and `#78716c` against the warm `#f4f2ed`
canvas. Header ink and controls SHALL meet the contrast floor. Delivery SHALL keep its own
families — Committed slate, In Progress indigo and Done green.

#### Scenario: Discovery columns on warm paper

- **WHEN** a Discovery board is drawn in the light theme
- **THEN** its three columns use the violet/plum, amber/gold and warm-taupe surfaces, headers and
  dashed borders for their family
- **AND** white cards and Delivery columns keep their own six-stage family colours

#### Scenario: Dark Discovery columns

- **WHEN** a Discovery board is drawn in the dark theme
- **THEN** Ideas uses `#231636` surface, `#3f2a6b` header and `#6b21a8` border
- **AND** Explore uses `#2c1a0f` surface, `#78350f` header and `#92400e` border
- **AND** Ready to commit uses the taupe `#292524` header, `#1c1917` surface, `#57534e` border
  and `#a8a29e` accent
- **AND** Delivery keeps its slate, indigo and green families
