# Design

## One walk, everywhere

Stage already answers this question: `effectiveStage` walks ancestors and splits copy nothing. Kind now answers it the same way, and the explicit copy the first cut wrote into `splitLaneNodes`/`addLaneNode`/`insertLaneAfterNode` is removed. The copy made the reading depend on edit order:

| Parent marked Queue… | Child under the copy rule | Child under the walk |
|---|---|---|
| before the split | Queue (copied), and stays Queue if the parent is later unmarked | Queue, following the parent until marked itself |
| after the split | Queue (walk) | Queue (walk) |

Two mechanisms, two answers for the same board. With only the walk there is one: **own mark, else nearest marked ancestor, else Active** — for board lanes (`effectiveLaneKind`) and template lanes (`effectiveTemplateLaneKind`) alike, since both run through the same kernels and the same popover. A child marked Active under a Queue parent reads Active; a container marked Queue queues every unmarked cell beneath it; re-marking either level re-reads immediately. Duplicated lanes keep their own marks (the clone spreads them), which is the copy's one legitimate case: a duplicated subtree is a new lane, not a descendant.

## Templates

`TemplateLane.kind` mirrors `Lane.kind` in every way that matters: same two values, same default, same settings popover (the template editor passes `setKind` only for cards flows, exactly as the initiatives flow hides WIP there). The slim bridge to the kernels already carries the field (`LaneNode.kind`); `unslim` maps it back. Instantiation (`lanesFromTemplate`) and capture (`templateFromBoard`) spread it like `wipLimit`, so the mark crosses in both directions — a board made from a template starts with the template's queues, marked in their headers before anyone edits.

Persistence is one nullable column (`template_lanes.kind`, migration `0058`, schema 58), read and written through the same known-values-only guard as board lanes. An initiatives-flow template lane never gets the option, and the domain act refuses it there as the board's does.
