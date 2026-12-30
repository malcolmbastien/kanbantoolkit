# Proposal

## Why

A Full card with type None and no status mark except its priority drew a bare 26px header strip
containing only the priority square, leaving empty white space above the title. The priority can
stay in the top-right corner in the title row instead, so the card starts at its title.

## What Changes

- On a Full type None card whose only top-right mark is priority, omit the bare header strip and
  place the priority square at the top-right of the title row.
- Keep the bare header row when a status mark such as Blocked, Unowned, a warning or a held lock
  is present alongside priority.
- Update tests, guide docs, AGENTS and the board-model capability spec.

Out of scope: typed cards, Summary/Compact/Mini layouts, or changing priority's meaning.
