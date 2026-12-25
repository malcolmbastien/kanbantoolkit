## ADDED Requirements

### Requirement: The Work map clusters connected work and people deterministically

The Work map's Map reading SHALL place nodes with a deterministic force layout: connected people
and initiatives attract into clusters, unrelated nodes separate, and no two node cards overlap.
The same graph SHALL yield the same bounded coordinates, and the layout SHALL work for disconnected
components.

#### Scenario: Shared work forms a cluster

- **WHEN** two initiatives share a person or people
- **THEN** those people and initiatives sit together while unrelated work sits apart
- **AND** no node card overlaps another

#### Scenario: Repeated renders and disconnected work

- **WHEN** the Work map is drawn again for the same graph, including separate components
- **THEN** every node receives the same finite, in-bounds coordinates
