# Proposal

## Why

Plain CSV import recognised only a few exact headers and showed only a count before writing. A team
arriving with a spreadsheet had to map headings by hand each time and could not see the cards they
were about to create.

## What Changes

- Common spreadsheet headings are recognised in their usual spellings — card/task/work-item names,
  workflow status, assigned to, labels/tags, description, type, created/completed/due dates, parent
  and archived.
- A person’s correction to a column heading is remembered by header in this browser for the next
  import; moving a field off a heading forgets the old meaning unless another field uses it.
- The preview shows the first five cards as they will arrive — title, stage, type, people, tags and
  due date — and says nothing is written until Import.

## Capabilities

### Modified Capabilities

- `import-export`: plain CSV heading detection, remembered mapping and a card preview before import.

## Impact

- `src/domain/import.ts`, `src/lib/csvMemory.ts`, `src/components/ImportBoardDialog.tsx`
- Unit and Playwright tests, `docs/import.md`, `openspec/specs/import-export/spec.md`
