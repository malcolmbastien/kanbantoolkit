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
