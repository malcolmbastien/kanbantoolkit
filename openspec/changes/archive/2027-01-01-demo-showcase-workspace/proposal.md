# Proposal

## Why

The browser demo is the first instance many people see, and it is also what **Reset demo data**
restores. It should read as one coherent company story whose signals light up every board type,
view and report, not as a set of isolated fixtures. A few surfaces currently have nothing to show
on first visit: ready-to-commit discovery options, exit criteria, note/mention history, inline
references and archived unfinished work.

## What Changes

- Keep the existing Meridian programme storyline and test-critical boards, cards and histories,
  while filling the missing cross-view signals.
- Add discovery options in Explore and Ready to commit so Discovery, commit-to-delivery, End-to-end
  and Work map show the whole pipeline.
- Add exit criteria with partial ticks on the Support cards flow.
- Add inline references, an external link, comment history with mentions and assignment history so
  the drawer, My work, Inbox, Search and card faces show those features.
- Add one cancelled delivery card and one discarded discovery option so Archive shows both
  unfinished outcomes alongside completed work.
- Keep the seeded board activity stream and guard the coverage with a unit test contract so a
  future edit cannot silently erase a showcased signal, and update affected browser expectations.

## Capabilities

### Added Capabilities

- `demo-workspace`: the browser demo and reset dataset show a coherent full-instance example with a
  protected coverage contract.

## Out of Scope

- Changing board/lane structure, templates, board names or the fixed demo date.
- Seeding server-hosted attachments (Files remains server-only) or server-side database content.
- Scenario packs or selectable demo templates; one coherent story stays the demo.
