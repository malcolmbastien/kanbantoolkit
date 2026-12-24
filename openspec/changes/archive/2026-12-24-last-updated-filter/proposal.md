# Proposal

## Why

Card filters can narrow by how long ago a card was created and how long it has sat in its current
lane, but not by when the card last changed. Work that has gone quiet is only visible through the
stale signal; a reviewer cannot ask for cards not updated in a week. The Search view also labels
its lane-age filter **Age** without explaining it, while every other surface calls it **Time in
lane**.

## What Changes

- Add a **Last updated** card filter with the same Any time / 7+ days old / 14+ days old / 30+ days
  old choices as **Date created** and **Time in lane**, including saved filters, active counting,
  URL tokens and the Search filter block.
- Record when an item was last changed and derive the filter age from that stamp (falling back to
  the newest recorded history entry or creation day for cards written before the stamp existed).
- Rename the Search view's **Age** filter to **Time in lane**, with **Any time in lane** as its
  empty choice.

## Capabilities

### Modified Capabilities

- `board-model`: adds the Last updated card filter and includes it among filter choices.
- `search`: groups eight filter fields including Time in lane (renamed from Age) and Last updated.
