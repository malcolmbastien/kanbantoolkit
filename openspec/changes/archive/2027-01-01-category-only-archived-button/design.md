# Design

`BoardWorkspace` renders the Archived toggle only when `homeCategoryId` is set and the boards tab
is active. `archivedView` requires the same condition, and the archived pool is empty without a
category, so All boards and label views cannot show archived boards or a workspace-wide archived
reading. The archived view stays category-scoped with its band filter, Back to category action and
Unarchive actions. This is view state only; no workspace field or migration changes.
