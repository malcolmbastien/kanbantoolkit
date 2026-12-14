# Design

## Two marks, Active the default

The PR (commit `8ef0afe`) shipped three states — unset, Queue, Activity — as "a mark only". Three states buy an ambiguity the metric then has to guess through: efficiency over an unclassified lane is undefined behaviour dressed as a choice. With two, unset stored *is* Active: every existing lane is Active on day one, no migration of meaning, and history (moves with no stamp) reads consistently. The stored field is still optional in the model — `kind` absent means Active — because writing `active` on every lane to say the default is noise; Queue is the only value that needs storing, and Active is stored when a lane is switched back from Queue so the choice reads back the same way.

"Active" is the label (the PR called it Activity); the key is `active`. Effective kind walks the lane's ancestors like stage does: a container marked Queue queues its cells unless a cell marks itself Active. Splits and additions inherit the parent's mark explicitly, so a copied cell reads the same before its own mark is ever touched.

## Stamped on the move, like stage

Moves already stamp `toLaneId`/`toStage` — for exactly the reason kinds must stamp too: stages are fixed while lanes are renamed, split and rearranged, and a history written in stages cannot be corrupted by later design. A lane's kind is *editable*, so it is even less safe to look up by lane id at read time. Each move entry therefore also carries `toLaneKind`, written as the card lands. Intervals before the first move (creation position) and moves predating the stamp read as Active, the default — the same answer the two-option model gives everywhere else.

## The readings

All three clocks share one vocabulary already in `metrics.ts`: `committedAt` (first exit from Backlog; creation for a card made committed) and the new `inProgressAt` (first entry to In Progress, by the same shape).

- **Lead time** = committed → stop. This is today's cycle definition under its new name; the number doesn't change, the word finally matches what teams mean ("how long did committed work take").
- **Cycle time** = In Progress → stop. A card that goes Backlog → Done without entering In Progress was never being worked in the stage sense; it has a lead time and no cycle time, rather than a cycle time measured from a commitment it never spent In Progress after.
- **Flow efficiency** = active-lane time / window, where the window is committed → stop and active time is the part of the window spent in lanes whose stamped kind is Active. Queue time after commitment (a Ready queue in Not Started, a review queue in In Progress) counts against it; backlog time before commitment is outside the window entirely. No commitment yet, no efficiency.
- **Backlog health** = the cards whose stage *now* is Backlog: count, median age and oldest age (age = time since creation, the only clock a backlog card has). It is a section of its own on the Flow screen and enters no delivery sample: lead/cycle/efficiency/throughput samples are delivered-and-committed by construction once lead starts at commitment.

The stage segments in the drawer (waiting/working/finished by stage) stay — they are stage shares, still true, and the efficiency figure beside them now says what it is a share *of*.

## Persistence

One nullable column: `lanes.kind`, migration `0057`, schema 57. Unknown values on read are dropped to the default (Active), the same defensive reading the icon keys use — a workspace written by a newer build must not fail to load on an older one. The converter maps Kanbanize flow type 2 → Queue, 1 → Active (writing Active explicitly only where the column is the cell's own statement, as it already does for limits).

## What deliberately does not change

Throughput (delivered per week — already committed-work-only by construction), WIP, aging (already excludes Backlog by default), and the forecast scope (already excludes Backlog unless included). Exit criteria remain unbuilt; the kind gates nothing.
