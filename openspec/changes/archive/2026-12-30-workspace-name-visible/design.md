# Design

`GET /api/auth/providers` includes `workspaceName`, stored on `useAuth`. The top bar brand label,
phone workspace label, InstanceGate name and `titleFor` suffix read it. WorkspacePanel sets it in
`useAuth` after PATCH; the server update now writes both `workspace` and `workspaces`. The store's
`useAuth.subscribe` only reacts when the auth user object changes, so updating the name does not
re-run `reflectAccount` and reset the current view.
