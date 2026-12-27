# Proposal

## Why

Expanding a quiet initiative showed an **Issues with warnings** heading over a filler **No issues
with warnings.** line, and the initiative's own warnings were mixed into the same list as issues
on its connected cards.

## What Changes

- Draw the expand chevron and rollup only for an initiative with warnings; quiet rows keep their
  derived status and open nothing.
- Split `initiativeWarningReading` into `own`, `issues` and `general` findings; the row warning
  count sums all three.
- Show non-empty sections in order: **Initiative warnings** (the initiative's own warnings),
  **Issues with warnings** (specific connected issues), **Work below** (subtree findings with no
  named issue).
- Update unit and e2e coverage, guides, AGENTS and the initiative-hierarchy spec.

Out of scope: health rules and the warning counts' underlying findings.
