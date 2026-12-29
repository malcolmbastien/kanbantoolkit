# Design

`SendToDelivery` becomes a per-card arrow button (`data-send-to-delivery="<itemId>"`, named
`Send <title> to Delivery`) rendered by `LaneBox` beside the card wrapper only when the option is
in a readyToCommit stage, the surface is interactive, not in edit mode, not filter-dimmed and not
in a parent/child pick. It computes targets from `commitTargets` and either commits to a single
destination or opens `openCommitPicker` for that item. The column footer no longer renders a
Ready to commit action.
