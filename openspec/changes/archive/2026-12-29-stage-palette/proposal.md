# Proposal

## Why

The old stage columns reused two cool families (Explore sky next to Committed blue) and two
blue/purple families across the board (Committed blue next to In Progress violet), and Stitch's
first revision still had two greenish columns and two blue/purple-ish columns. Those pairs are
harder to tell apart for people who are colour-blind or hard of seeing colour. Stitch's
independent recommendation after that feedback gives each of the six stages one distinct colour
family, with separate light and dark tokens.

## What Changes

- The six stage columns use six families: Ideas slate, Explore yellow-gold, Ready to commit
  fuchsia-magenta, Committed blue, In Progress burnt terracotta and Done emerald; legacy Backlog
  aliases Ideas and Not Started aliases Committed.
- The same families flow through board columns, initiative sections, stage chips, pills, dots,
  progress bars, Cumulative Flow, Timeline stage bars and the work map.
- Stage accents carry light and dark `--color-stage-*` tokens; fuchsia and orange dark token ramps
  are added to `src/dark.css` and the In Progress initiative tint moves to orange.
- A saved style guide records Stitch's recommendation, tokens, reserved status semantics and
  non-colour cues.

Out of scope: card type, tag, priority or warning colours; rollup, WIP or status rules; layout.
