# Design

## Context

`CardBase` has three render paths. Summary already draws a warning triangle in the header and Blocked after it. Mini draws a blocked marker at the top-right corner and a warning marker at the bottom-right. The two Full paths draw warning badges in the body: Late start/Unowned (and a rolled-up blocked pill) on a team card, and health-flag badges on a wide initiative card. Blocked already owns the top-right slot in both Full paths.

## Goals / Non-Goals

**Goals:**

- Put a Full team card's warning badges beside the header controls, where Blocked sits; keep an initiative card to its child pips.
- Make Blocked the only top-right alert on a blocked card, at every detail level.
- Preserve every warning's words and reason.

**Non-Goals:**

- Changing which facts raise a warning.
- Moving footer due/age chips or the dependency count.
- Condensing several team-card warnings into one badge.

## Decisions

- **One slot, two occupants.** The header cluster renders Blocked when the card is blocked; otherwise it renders the warning badges. This is a conditional in the same place both Full paths already render Blocked, so the corner never carries both.
- **Team badges move; initiative aggregates do not.** A team card can carry at most one of Late start/Unowned, plus a rolled-up blocked pill, so they wrap in the header cluster. An initiative can carry many health flags; drawing them beside the title crowds out the title and repeats what the child pips already mark, one pip per child. So the wide card drops the aggregate badges and keeps only its own late start in that slot.
- **The blocker-reason box stays in the body.** It is an explanation, not a badge; the badge is the state. Removing it would hide why the card is blocked.
- **Summary and Mini follow the same precedence.** Their warning triangle/marker is suppressed on a blocked card. Their reasons remain in the title, hover reading, accessible name and drawer, so suppression is visual only.
- **No new vocabulary.** Badge labels, tones and reasons are unchanged; only placement and precedence change.

## Risks / Trade-offs

- Aggregate initiative flags are no longer visible on the card face. The drawer and dashboard still list them, and each flagged child pip names its own warning on hover.
- A blocked card no longer shows its other warning badges on the face. The drawer still lists them, and the blocker is the fact a reader must act on first.
