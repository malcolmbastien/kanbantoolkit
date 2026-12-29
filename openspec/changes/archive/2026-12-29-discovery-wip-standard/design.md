# Design

## Context

Discovery-specific WIP branches lived in `LaneBox.tsx` (header, WipBand, folded strips, container
frames) and `ColumnStrip.tsx` (handheld strip pills/labels). Delivery already used
`WIP_SURFACE.over`, `WIP_PILL.over`, `WIP_PILL.at` and the labels **Over WIP limit** / **At limit**.

## Goals / Non-Goals

**Goals:**

- One WIP warning vocabulary and colour system for Discovery and Delivery.
- Remove the violet **Crowded** branch and neutral Discovery at-limit special case.
- Keep normal Discovery dashed frames and stage tints intact.

**Non-Goals:**

- Changing WIP counts, limits, policies or move rules.
- Changing Discovery's stage palette or sub-nav bar.
- Changing how initiatives-section WIP warnings read.

## Decisions

- **Delete the Discovery WIP special cases.** `WipBand`, lane headers, folded strips and
  `ColumnStrip` use `WIP_SURFACE` and `WIP_PILL` unconditionally. The `discovery` prop leaves the
  strip components because no styling depends on it there.
- **Let a breach override dashed framing.** Discovery columns are dashed normally, but an
  over-limit column wears Delivery's solid rose breach border and hazard header so the alarm reads
  identically.
- **Use option wording in titles.** Tooltips count options on Discovery and cards elsewhere, while
  the visible warning label is the shared **Over WIP limit** / **At limit**.

## Risks / Trade-offs

- An over-limit Discovery column loses its dashed frame while breached; this is intentional so the
  breach treatment is consistent across boards, and the dashed frame returns when the count drops.
