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
