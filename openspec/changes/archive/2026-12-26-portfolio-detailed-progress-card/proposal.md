# Proposal

## Why

The Objectives rail card should carry only a high-level progress summary: a single-fill bar,
percent and done count with the initiative count. The detailed stage breakdown belongs in the
focused objective detail where there is room to show a prominent Progress card with a large
percentage, done-of-total count and segmented bar.

## What Changes

- Replace the rail card's segmented stage bar with a high-level single-fill progress bar, keeping
  the `percent% · done/total done` reading and the initiative count pill.
- Add a detailed **Progress** card to the focused detail after static objective information (and
  before mapped initiatives): large percent, `done of total done` count and a full-width segmented
  `StageProgressBar` across done, in progress, not started and backlog.
- Keep the progress card absent for an unserved objective and do not restore the removed Health
  tile or warning callout.
- Update tests, guides, AGENTS and the spec; archive and validate.

Out of scope: objective readings, mapped initiative rows, warning handling or the period summary.
