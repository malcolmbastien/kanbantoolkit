# Design

## Where the gate lives

The rule lives in `moveCard` in `src/domain/move.ts`, the one seam shared by a drag, the card menu,
the panel's Column control, the command palette, `/api/v1`, and MCP. It runs after the same-cell
position shortcut (so reordering inside a cell is not leaving it) and before the WIP check (so a
`justify` reason is never collected for a move the source cell will refuse anyway). The check reads
the card's current placement's cell, so entering a cell that lists criteria is not itself gated.

`exitCriteriaBlock(item, lane)` in `src/domain/exitCriteria.ts` is the pure helper: it counts the
cell's unticked criteria (`openCriteria`) and returns `{ laneId, laneName, remaining, message }` or
`undefined`. The message is `<cell> has N unticked exit criteri[on|a].`, matching the terse
sentence style of the WIP refusals. The refusal code is `exit_criteria_open` and details are
`{ laneId, laneName, remaining }`.

## How a person hears it

The store treats `exit_criteria_open` like `wip_blocked`: `moveCard` returns `false` without writing
a placement or position, and announces `<title> was not moved: <message>`. Because every single-card
path uses `moveCard`, the drag, menu, palette, panel and keyboard all speak the same sentence, and the
announcer's live region carries it to a reader who cannot see the card spring back. Group moves
through `moveCardsToLane` and moves to another board are judged before anything is written; one
blocked card refuses the whole selection and announces the count and the gate's message. The server
already maps a domain `refused` outcome to `422` with its code/message/details, so `/api/v1` and MCP
expose the gate without a second rule.
