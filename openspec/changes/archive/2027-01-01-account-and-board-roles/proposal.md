# Proposal

## Why

The service currently separates an instance role from a workspace role, while every board inside a
workspace shares one workspace-wide permission set. Teams need a simpler model: account-level roles
for administering the account and creating boards, and per-board roles for deciding who reads,
works on, manages or administers each board. Readers must be strictly read-only, including no
comments.

## What Changes

- Replace the instance/workspace role distinction with three account roles: **Admin**, **Board
  Creator** and **Board Reader**.
- Add per-board access: each board is **workspace-visible** or **private**, and each person holds a
  board role of **No Access**, **Reader**, **User**, **Manager** or **Administrator**.
- Let a Board Creator create boards and become that board's Administrator, so they can manage the
  new board's settings and users without full account Admin access.
- Make Board Readers strictly read-only everywhere: they may read boards granted to them and follow
  subscriptions and mentions, but cannot create, edit, move or comment on cards or change board
  design and settings.
- Filter every board-aware read by the caller's visible boards, so private boards do not appear in
  workspace payloads, search, activity, changes, attachments, API/MCP responses, inbox or digests.
- Add an **Access** tab to Board settings for account Admins and board Administrators to choose the
  visibility and per-person board roles.
- Keep categories and labels as organisation only; they grant no access.

## Capabilities

### Modified Capabilities

- `admin-access`: account roles replace the instance-role axis; board roles and private boards join
  the permission model.
- `board-model`: Board settings gains an Access tab for board visibility and board users.

## Out of Scope

- Billing, plans, paid seats or license tiers.
- An Owner concept — there is only Admin.
- Role-scoped share links, per-card permissions, or using categories/labels as permission groups.
