# Design

`MoveBlockedNotice` schedules an 8-second `setTimeout` to `dismissMoveBlocked` keyed on `notice.id`
and cleans it up on unmount or a new refusal, so a second refused attempt restarts the full
window. The **Review exit criteria** button and its `openItem` handler are removed; the **Dismiss**
and X buttons remain. The notice's other clearing paths (tick, open card, successful move, board or
view change) and the sr-only Announcer are unchanged.
