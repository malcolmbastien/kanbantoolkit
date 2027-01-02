# admin-access Specification

## Purpose

Defines account roles (Admin, Board Creator, Board Reader), per-board roles and access, and the
credentials and records an administrator manages.

## Requirements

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

An account Admin SHALL be able to verify the chain and export the trail as NDJSON ending in the
chain head. The server SHALL verify at boot and periodically and log the first broken row without
stopping. A Board Creator or Board Reader SHALL be refused.

#### Scenario: Anchoring an export

- **WHEN** an account Admin requests `/api/admin/audit/export.ndjson`
- **THEN** the final line contains the chain head

#### Scenario: Access

- **WHEN** a Board Creator or Board Reader requests verification or the NDJSON export
- **THEN** the answer is 403

### Requirement: Account roles are Admin, Board Creator and Board Reader

The account SHALL carry one role: **Admin**, **Board Creator** or **Board Reader**. There SHALL NOT be
a separate instance-administrator role. Admin SHALL administer the account, its people, settings and
every board; Board Creator SHALL create boards and work where a board role allows; Board Reader SHALL
be read-only.

#### Scenario: Admin administers the account

- **WHEN** an Admin opens account administration and changes another person's account role
- **THEN** the change applies to their next request
- **AND** the last active Admin cannot be demoted, deactivated, removed or deleted

#### Scenario: Board Creator creates a board

- **WHEN** a Board Creator creates a board
- **THEN** the board is created and the Board Creator is granted the Administrator board role on it
- **AND** they may manage that board's settings and users without account Admin access

#### Scenario: Board Reader is read-only

- **WHEN** a Board Reader views a board granted to them
- **THEN** they can read the board, its cards and updates and follow subscriptions and mentions
- **AND** they cannot create, edit or move cards, comment, upload files, create boards or change board design or settings

### Requirement: Board roles grant per-board capabilities

Each board SHALL give a person one of **No Access**, **Reader**, **User**, **Manager** or
**Administrator**. The role SHALL be configured per board, and an account Admin SHALL implicitly be
that board's Administrator.

#### Scenario: Board role capabilities

- **WHEN** a person holds Reader, User, Manager or Administrator on a board
- **THEN** Reader may only view, User may also create, edit, move and comment on cards, Manager may also change layout flow WIP limits and board settings, and Administrator may also manage board users and board access

#### Scenario: A Board Reader receives a board grant

- **WHEN** an account with the Board Reader role is given a board role
- **THEN** only Reader or No Access can be granted
- **AND** they remain unable to edit or comment

### Requirement: Boards are workspace-visible or private

Every board SHALL be workspace-visible or private. A workspace-visible board SHALL use each account
role's default board role unless an explicit board role overrides it. A private board SHALL be
visible only to its explicit board members and account Admins.

#### Scenario: A private board is hidden

- **WHEN** a person has No Access to a private board
- **THEN** the board, its cards, placements and links do not appear in their workspace payload, search, activity, changes, attachments, API or MCP responses, inbox or digest

#### Scenario: Board access is managed

- **WHEN** an account Admin or that board's Administrator changes board visibility or a board role
- **THEN** the change is recorded in the audit trail and applies to the affected person's next request

### Requirement: Board settings offers an Access tab to board administrators

Board settings SHALL show an **Access** tab to an account Admin or that board's Administrator. The
tab SHALL let them choose workspace-visible or private visibility and each workspace member's board
role.

#### Scenario: Managing board users

- **WHEN** an account Admin or board Administrator opens Board settings' Access tab
- **THEN** they see the board visibility and each member's account role and board role
- **AND** saving updates the board's access

#### Scenario: A board Manager opens Board settings

- **WHEN** a board Manager, not Administrator, opens Board settings
- **THEN** the Access tab is not offered

### Requirement: Categories and labels grant no access

Board categories and workspace labels SHALL remain organisational metadata and SHALL NOT grant or
restrict access to boards or cards.

#### Scenario: A category contains a private board

- **WHEN** a person can read a category or label but has No Access to a private board in it
- **THEN** that board is not listed or readable for them
