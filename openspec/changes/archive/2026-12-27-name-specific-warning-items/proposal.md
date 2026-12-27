# Proposal

## Why

Warnings that point at one particular issue currently say only a count, such as "Waits on 1 item
that is not done" or "1 card below is explicitly blocked". The person cannot tell which item the
warning is about without opening another view.

## What Changes

- Name the specific item in a warning's reason when the finding relates to one item:
  - A card or initiative waiting on one open dependency names it in quotes and says it is not done yet.
  - Several dependencies keep the count and list the item titles.
  - One late sub-task names its text.
  - Initiative health flags about one card below (blocked, waiting, discarded, unowned, late start,
    ending later, still in Backlog) name that card; waiting also names its blocker(s).
- Keep labels, counts, tones and the `items` lists unchanged so existing navigation and grouping stay
  the same.

Out of scope: changing which rules fire or how many warnings a card carries.
