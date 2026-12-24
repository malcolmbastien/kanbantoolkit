# Design

`Board.linkedBoardIds` becomes `Board.linkedWorkflows?: BoardWorkflowLink[]`, each `{ boardId,
flowId }`. A v45 persisted migration translates each old board link to that board's initiatives
flow; demo links are stored in the new shape. `linkableWorkflows` and `canLinkWorkflow` in
`domain/board.ts` expose the candidates and the write rule: team boards offer their initiatives
flow and cards flows, coordination boards their initiatives flow; an existing pair and board-level
cycles are refused. The store adds `addLinkedWorkflow` / `removeLinkedWorkflow` (and keeps board
aliases), and removes links when a board or flow is deleted. Board-level graph helpers, dashboard
linked work and attention derive unique board ids from linked workflows.

`ManagementBoard` renders one band per link. Initiatives links keep `BoardSummary`; cards links
use `BoardCanvas` with `interactive={false}` and the host board's detail (`viewedBoardId`), with
the workflow's own header colour/icon and a board + workflow identity. `LinkBoardDialog` lists
candidate `{ board, flow }` workflows (searchable by board or workflow name) and `BoardSettings`
lists linked and candidate workflows with checkboxes. The section heading becomes **Linked
workflows** with a workflow roll-up count.
