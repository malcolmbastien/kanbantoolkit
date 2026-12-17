# Design

A card move is backward when the destination's effective stage has an earlier rank in
`['backlog', 'notStarted', 'inProgress', 'done']` than the source's. `movesBackward(lanes, from,
to)` in `src/domain/lanes.ts` owns that comparison; a same-stage move and an unknown stage are not
backward, so the existing gate still applies to them. `moveCard` skips `exitCriteriaBlock` only for
a backward move, `exitCriteriaMoveBlock` skips the refusal preview for the same destinations, and
`moveCardsToBoard` applies the same comparison against its destination lane. Every other path
already funnels through `moveCard`, so the menu, panel, palette, bulk lane moves, API and MCP follow
without a second rule. `exitCriteriaBlock` and the error code/details are unchanged.
