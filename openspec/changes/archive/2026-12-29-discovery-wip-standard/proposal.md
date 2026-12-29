# Proposal

## Why

Discovery's over-limit state used a separate light-violet **Crowded** nudge and a neutral
at-limit pill, while Delivery used the board's rose hazard-tape **Over WIP limit** breach and
amber **At limit** warning. The violet read like an extra status colour rather than a WIP breach,
and the same condition should use the same warning language on both boards.

## What Changes

- Discovery's over-limit columns use the same rose hazard-tape, solid rose header, alert icon,
  rose count pill and **Over WIP limit** wording as Delivery.
- Discovery's at-limit columns use the same amber **At limit** pill and quiet amber line as
  Delivery.
- The light-violet **Crowded** treatment and `data-wip-tone="crowded"` state are removed from
  lanes, folded strips and the handheld column strip.
- Solid rose over-limit framing replaces dashed Discovery framing on an over-limit column; normal
  Discovery columns stay dashed.

Out of scope: stage colours, card faces, Discovery sub-nav chrome and WIP move enforcement.
