# admin-access Specification

## Purpose

Defines the two axes of authority — the instance and the workspace — and the credentials and records
an administrator manages.

## Requirements

### Requirement: Instance and workspace authority are separate

An instance administrator SHALL be able to administer the deployment and enter any workspace; a
workspace role SHALL govern only that workspace's work. A workspace administrator SHALL NOT gain
instance authority by holding it.

#### Scenario: A workspace admin

- **WHEN** a person administers one workspace but not the instance
- **THEN** instance administration endpoints refuse them
- **AND** their workspace powers are unchanged

### Requirement: A token carries scopes, never a role

An API token SHALL act as the person who minted it, SHALL be limited to the scopes it was given, and
SHALL be revocable. A token SHALL NOT be able to grant itself another scope or act as somebody else.

#### Scenario: A read-only token

- **WHEN** a token with `items:read` attempts a write
- **THEN** the write is refused
- **AND** the audit row names the token

### Requirement: Provisioning follows the directory

SCIM SHALL create, update and deactivate people from the operator's directory, SHALL be authenticated
by an administrator-minted token, and SHALL NOT let a directory group grant workspace authority by
itself.

#### Scenario: A deactivated directory user

- **WHEN** the directory deactivates a person
- **THEN** their next request is refused

### Requirement: The audit trail is append-only and bounded

An administrative act SHALL write an audit row naming the actor, the action, the target and the time.
The trail SHALL NOT be editable through the API, and SHALL be retained for the configured period.

#### Scenario: Reading the trail

- **WHEN** an administrator reads the audit trail
- **THEN** rows are newest first and no row can be changed or deleted through the API

### Requirement: Personal developer tools live under Profile

The signed-in person's account menu SHALL offer Profile and SHALL NOT offer a separate Developer
entry. The Profile dialog SHALL provide Profile and Developer tabs; the Developer tab SHALL contain
**Machines and agents** token management and **Connect an agent**. The token list SHALL show a
provider or generic agent mark beside each token name.

#### Scenario: Opening the Developer tab

- **WHEN** a signed-in person opens Profile and selects the Developer tab
- **THEN** the dialog shows Machines and agents and Connect an agent
- **AND** the account menu has no separate Developer entry

#### Scenario: Revoking a token from Profile

- **WHEN** a person revokes a token in Profile → Developer
- **THEN** the token is revoked through the existing token endpoint

### Requirement: Token writes are named in the audit log

Every write through `/api/v1` SHALL write an `api.write` audit row naming the token's owner as actor,
the operation, the target item and the token id or name, while never storing the token secret.

#### Scenario: Agent card update is audited

- **WHEN** a token updates a card through `/api/v1`
- **THEN** an `api.write` audit row names the owner, the `item.update` operation, the item and the token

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
