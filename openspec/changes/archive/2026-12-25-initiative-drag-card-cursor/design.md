# Design

While an initiative is in the air, `BoardSummary` finds the cards workflow under the pointer and
sets/clears `data-drop-refusal` on that flow directly, clearing it when the pointer leaves, the drop
ends, or the lift is cancelled. The flow's existing refusal styling and a stylesheet rule make every
descendant show `cursor: not-allowed`, so card hover cursors cannot override the refusal. Releasing
over a cards workflow moves nothing.
