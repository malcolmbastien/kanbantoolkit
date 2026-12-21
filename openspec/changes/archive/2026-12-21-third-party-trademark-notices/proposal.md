# Proposal

## Why

- The import dialog names Trello and Jira and the Kanbanize migration tool names Kanbanize and
  Businessmap. Respecting those companies' intellectual property means clearly attributing their
  marks and stating that this project is not affiliated with or endorsed by them.

## What Changes

- The **Import a board** dialog shows a trademark and non-affiliation notice for the selected
  third-party source: Trello or Jira while that source is chosen, and no notice for Plain CSV.
- The importing guide and the Kanbanize migration README state the same notices.
- The Kanbanize migration CLI prints the Kanbanize/Businessmap notice on successful runs and in its
  usage text.

Out of scope: changing import, conversion, mapping or upload behaviour; the notices do not alter
any data or output file.

## Capabilities

### Modified Capabilities

- `import-export`: third-party import and migration surfaces carry trademark and non-affiliation notices.

## Impact

- `src/components/ImportBoardDialog.tsx`, `docs/import.md`
- `migration/kanbanize/README.md`, `migration/kanbanize/cli.ts`,
  `migration/kanbanize/convert.test.ts`
- `e2e/import.spec.ts`
- `openspec/specs/import-export/spec.md`
