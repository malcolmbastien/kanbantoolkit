## ADDED Requirements

### Requirement: Every new audit event is chained

Every new audit row SHALL carry a SHA-256 of its immutable event fields and the previous row's
hash. Rows written before the chain existed SHALL remain readable and be reported as legacy.

#### Scenario: A chained event

- **WHEN** two audit events are appended
- **THEN** the second row's previous hash equals the first row's hash and both content hashes verify

#### Scenario: A pre-chain database

- **WHEN** a database has rows from before the chain migration
- **THEN** verification succeeds and reports those rows as legacy

#### Scenario: An edited or deleted event

- **WHEN** a row's action or data is changed, or a middle row is removed
- **THEN** verification reports the first broken row

### Requirement: Retention keeps the chain valid

Retention SHALL delete only the oldest prefix in bounded batches and move an audit-chain
checkpoint to the last removed hash in the same transaction.

#### Scenario: Pruning old events

- **WHEN** retention removes the oldest rows in batches
- **THEN** the remaining suffix verifies and the checkpoint holds the last removed hash

#### Scenario: A new event after pruning

- **WHEN** a new event is appended after pruning
- **THEN** it links to the last kept hash and the chain still verifies

### Requirement: An administrator can verify and anchor the chain

An instance administrator SHALL be able to verify the chain and export the trail as NDJSON ending
in the chain head. The server SHALL verify at boot and periodically and log the first broken row
without stopping. An editor or workspace-scoped administrator SHALL be refused.

#### Scenario: Anchoring an export

- **WHEN** an instance administrator requests `/api/admin/audit/export.ndjson`
- **THEN** the final line contains the chain head

#### Scenario: Access

- **WHEN** an editor or workspace administrator requests verification or the NDJSON export
- **THEN** the answer is 403
