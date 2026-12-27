# Design

`objectiveInitiativeRows` calls `initiativeWarningReading` for each mapped initiative and counts its
specific warning issues plus its general findings. That is the warning count shown as `N warnings`
on the row, which equals the issue rows and general summary lines shown when the row is expanded.
The expanded header reads **Issue rollup** with no done-of-total count. The focused objective
detail no longer renders a separate warning callout; its static description and Key Results lead
directly into the mapped initiatives.
