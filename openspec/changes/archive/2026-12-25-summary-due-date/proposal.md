# Proposal

## Why

The collapsed **Details** summary in the card drawer shows an overdue chip such as **73d overdue**
without the card's actual due date. The reader can see how late the card is but not the day it was
promised for without expanding the fields.

## What Changes

- In the collapsed **Details** summary, show the absolute due date beside the due chip whenever the
  chip reads a relative day — overdue, due today or due in N days.
- Leave a later due chip alone when it already names the date, so the summary does not repeat it.

Out of scope: due chips elsewhere on the board, in Search, My work, Today or the dashboard, and
the expanded **Due** field.

## Capabilities

### Modified Capabilities

- `board-model`: the collapsed Details summary pairs a relative due reading with its date.
