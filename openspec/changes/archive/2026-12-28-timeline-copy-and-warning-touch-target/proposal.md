# Proposal

## Why

The Timeline no longer exposes cascade editing, so its canonical copied reading no longer names
or carries cascade state. On a phone, expanded portfolio warning issue links measured 23px tall,
just under the 24px touch floor inside a card.

## What Changes

- Drop retired cascade state from the Timeline URL contract, stored views and copied reading.
- Give portfolio warning issue links a 24px minimum hit target on coarse pointers.
- Keep the filter panel's Clear filters action available inside the open panel.

Out of scope: restoring timeline drag or cascade editing later.
