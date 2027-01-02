# Design

The permission model has two layers and no separate deployment-role axis.

## Account role

Stored in `workspace_members.role` (and group grants) with the existing tokens `viewer`, `editor`
and `admin`, labelled in the interface as **Board Reader**, **Board Creator** and **Admin**.

- **Admin** runs the account: people, settings, audit, backups, every board and every board's access.
  Admin is implicitly a board Administrator on every board, including private ones.
- **Board Creator** may create boards, manages boards where they hold Manager or Administrator, and
  works as a User on workspace-visible boards by default.
- **Board Reader** may read boards granted to them and follow subscriptions and mentions, but never
  edits, comments, creates boards or changes settings. Even an explicit board grant can only make a
  Board Reader a Reader.

## Board role

`boards.access_mode` is `workspace` or `private`; `board_members` carries explicit per-board roles
(`none`, `reader`, `user`, `manager`, `admin`). On a workspace-visible board a missing row uses the
account role's default (Admin → Administrator, Board Creator → User, Board Reader → Reader). On a
private board only explicit members and account Admins can see it.

- **Reader** views the board, its cards and updates. Read-only, no comments.
- **User** adds card create/edit/move/comment/attribute.
- **Manager** adds layout, flow, WIP-limit and board design/settings changes.
- **Administrator** adds managing board users, board access and deleting the board. Account Admins
  are implicit Administrators.
- A Board Creator who creates a board receives an explicit Administrator grant on it.

Board-scoped reads filter the caller's workspace document and every board-aware query (search,
activity, changes, movements, notes, attachments, API/MCP listings, inbox and digests) to boards
they can see. Categories and labels remain metadata and grant nothing.
