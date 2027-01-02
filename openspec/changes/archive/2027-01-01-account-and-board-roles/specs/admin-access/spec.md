## REMOVED Requirements

### Requirement: Instance and workspace authority are separate

**Reason**: The instance-role axis is removed; account roles (Admin, Board Creator, Board Reader) and per-board roles are the two permission layers.

**Migration**: Existing instance administrators become account Admins; existing workspace roles map to account roles and workspace-visible boards keep their default board roles.

## ADDED Requirements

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
