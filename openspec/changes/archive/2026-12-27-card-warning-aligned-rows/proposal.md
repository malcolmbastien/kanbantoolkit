# Proposal

## Why

Card warnings wrapped as loose chip-then-sentence pairs, so labels and reasons did not share a left
edge from one warning to the next and long reasons or named references could push the warning box
around.

## What Changes

- Lay each warning in a card's drawer warning box out as a two-column grid row: a bounded `8rem`
  label column with a wrapping chip and a flexible, wrapping reason column.
- Use the same aligned rows in the parent-initiative warning box on a card.
- Keep named warning references wrapping inside the reason column without widening the box.

Out of scope: the initiative warning strip, which retains its non-wrapping chip row and expansion.
