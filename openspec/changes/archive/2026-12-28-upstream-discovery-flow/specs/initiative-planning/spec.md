## ADDED Requirements

### Requirement: Planning reads delivery work only

Planning SHALL read only the board's delivery flows and the delivery work below its top-level initiatives. Discovery options, discovery moves and abandoned discovery options SHALL NOT appear as initiatives, deliveries, open or backlog counts, commitment dates, delivery times or forecast samples.

#### Scenario: An option in discovery

- **WHEN** an option sits in Ready to commit on the board's discovery flow
- **THEN** Planning shows no delivery unit or forecast entry for it

#### Scenario: Options discarded before commitment

- **WHEN** several options are discarded from discovery
- **THEN** Planning's open, delivered and delivery-time readings do not change

#### Scenario: Delivery leaves unaffected

- **WHEN** a leaf card is delivered through a delivery flow
- **THEN** Planning reads its delivery exactly as before
