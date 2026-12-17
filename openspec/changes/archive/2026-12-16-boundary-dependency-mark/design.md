# Design

The boundary workflow is a lens, not a persisted `BoardFlow`, so it must not read or write a flow's
editable colour or icon. `WorkflowHeader` gains an optional `mark` ReactNode that replaces
`<FlowMark>` entirely; the boundary workflow passes a fixed `BoundaryMark` built from Lucide's
`Link2` in `text-amber-800`, sized to the other workflow marks. The icon matches the **linked**
badge the boundary cards already wear and contrasts with the amber header. No appearance editor is
passed, so even **Edit layout** offers no picker for it.
