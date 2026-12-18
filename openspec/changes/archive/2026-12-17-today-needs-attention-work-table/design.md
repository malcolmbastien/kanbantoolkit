# Design

My work keeps the four assigned-work counts as signal tiles in a four-column grid. Each tile is a
button with a pressed ring; the summary strip below names the current tab or selected signal and
offers Clear filter. The table reads `MyWorkRow` plus the lane stage from the placement, priority
metadata from `PriorityBadge`, `DueChip` for the promise, and `StartChip` for target start. Signal
pills use the shared flag badge shape and tones for Blocked, Overdue and Due this week only. Rows
and the Open control call the same board-and-item open path.
