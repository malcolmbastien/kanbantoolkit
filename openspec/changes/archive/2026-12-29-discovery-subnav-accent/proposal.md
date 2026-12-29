# Proposal

## Why

Discovery and Delivery sub-nav bars currently look almost identical, so only the canvas tells the
two views apart. With the new six-family stage palette, Discovery needs a chrome accent that reads
as exploratory and warm without competing with Explore yellow, Ready to commit fuchsia, Ideas
slate, or the reserved warning/blocked/crowded signals.

## What Changes

- Discovery's sub-nav bar uses a warm parchment ground `#f7f4ec`, hairline `#d6cfc2`, a 2px
  warm-stone bottom stripe `#a89f91`, warm ink `#44403c`, a `#ede8dc` mode pill and `#44403c`
  active controls in light; dark tokens are `#24211d`, `#3a352e`, `#8c8273`, `#e7e2d8`,
  `#332e28` with `#d6cfc2` pill ink and `#d6cfc2` active controls.
- Discovery's canvas stays `#f4f2ed` with dot `#d9d4c8` in light; dark becomes `#1c1a17` with
  quieter dot `#2e2a24`.
- Delivery keeps its cool neutral sub-nav and flat `#e9eef5` ground.
- The saved stage style guide records the Stitch screen and rationale.

Out of scope: the six stage column palette, status semantics, card layouts and Delivery controls.
