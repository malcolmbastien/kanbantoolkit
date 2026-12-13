# Proposal

## Why

Teams replacing Kanbanize (Businessmap) need their export — boards, workflows, cards, checklists, history, hierarchy, dependencies and files — to land in this app faithfully, with every loss named rather than silent. The PR under review built exactly that converter on top of features this app now mostly has (checklist details, attachments). Porting it, in English, with the mappings that have no home here reported as dropped, gives those teams a supported path without adopting the parts of the PR we declined.

## What Changes

- `migration/kanbanize/` joins the repo: a reader for the export layout, the conversion itself, and three CLI commands in English — `convert` (export folder → `workspace.json` + `report.json` + oversized-description sidecars), `import` (post the workspace to an empty instance), and `attachments` (upload the export's files to their cards, idempotently). `npm run migrate:kanbanize` runs it.
- Reports name every cut or replaced value by an English code and card/lane id — never a title or text. Output filenames and report keys are English (`report.json`, `oversized/`, `attachments-report.json`).
- Mappings with no counterpart on `main` are **dropped and reported**, not silently lost: per-card colour (`colour_dropped`), relative links and refused fallback links (`relative_dropped`, `parent_link_dropped`, `dependency_dropped`), lane exit criteria and their ticks (`exit_criteria_dropped`, `criteria_ticks_dropped`), and queue/activity lane kinds (`lane_kind_dropped`). Exit criteria can be revisited when that feature is built; the converter will gain the mapping then.

Out of scope: colour/related/exit-criteria features themselves, renaming the export's own input folders (`rohdaten/`, `anhaenge/` are the export's layout), and any live/two-way sync.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `import-export`: a Kanbanize export can be converted to a workspace file with a named report of everything dropped or cut, then imported and have its files attached.

## Impact

- `migration/kanbanize/` (new) — reader, conversion, upload, CLI, synthetic fixture and tests; `migration/tsconfig.json`, root tsconfig reference, vitest include.
- `package.json` — the `migrate:kanbanize` script and the converter's dev dependencies (domino, turndown, @tiptap/core).
- `migration/kanbanize/README.md` — usage, conversion rules, report codes, and what is not migrated.
