# Proposal

## Why

Four Timeline details were still rough:

- The date editor offered a **Single-day target** button that added clutter.
- Derived rows repeated "from children" in the label list even though the dashed bar and tooltip
  already explained the derivation.
- Stage bars used darkened, muted chip colours rather than the clear tints and ink of the board's
  own root columns.
- The Dependencies toggle sat with the date scale controls while its legend appeared separately
  in the reading card, so related controls were split apart.

Clicking another Schedule control while one date editor was open only dismissed the first editor;
it needed to open the second immediately. Pressing down on a different timeline label cell also
closed the open drawer before the click reopened it, causing a flicker.

## What Changes

- Remove **Single-day target** from the date editor; keep **Save dates** and **Clear dates**.
- Remove the visible "from children" note from Timeline label rows; keep the dashed derived bar and
  tooltip explanation.
- Give the Timeline stage lens the board columns' own stage header tints and dark ink, including
  the theme-aware colour variables.
- Move the Dependency toggle into the reading toolbar beside its legend and away from the date
  scale controls.
- Let an outside press on another Timeline Schedule, calendar or link trigger switch straight to
  that popover; keep ordinary outside presses dismissal-only.
- Keep an open drawer through a press on another Timeline label cell so the click switches it
  without a close-then-reopen flicker.

Out of scope: dependency truth, schedule validation and other views' colour palettes.
