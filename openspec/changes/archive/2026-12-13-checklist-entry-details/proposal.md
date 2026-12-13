# Proposal

## Why

A checklist entry is today a line and a tick: nobody owns it, it has no day, and a ticked line cannot say when it was ticked. Teams hand a card's sub-tasks to different people with their own deadlines, so the drawer grows a second row under the entry — a person select and a date field, complete with a second calendar icon beside the due date already shown on the entry itself. That expanded row reads as a second, competing entry, and the calendar the user actually needs (the picker's) is buried inside it.

## What Changes

- A checklist entry may carry a person, a due date, and — while ticked — the time it was ticked. All three are optional labels on the entry; nothing derives from them.
- The entry row shows the person (initials) and the due day when set, as before in the PR this is ported from.
- Setting them happens in a **popover**, not an expanded row: the entry's calendar button opens a small fixed panel by the button — the same pattern as the colour and icon swatch popovers — holding the person select and a single date field. Opening the popover raises the native date picker (`showPicker`) so the click the user made on a calendar icon lands them in a calendar. Clearing the date is a button in the panel, not a second calendar.
- Ticking stamps the completion time; unticking takes it away.

Out of scope: exit criteria (a separate, later change), overdue readings for entry due dates on the card face, and any rollup or filter reading the new fields.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: a checklist entry is a line, a tick, and optionally a person, a due day and a completion time, set from a popover.

## Impact

- `src/domain/types.ts`, `src/domain/derive.ts` — the fields and the tick/assign/due helpers.
- `src/components/ItemPanel.tsx` — the entry row's person/due display and the calendar popover replacing the PR's expanded details row.
- `src/store.ts` — `setChecklistEntryAssignee` / `setChecklistEntryDue`; ticking stamps `doneAt` on both toggle paths.
- `server/workspace/*`, `migrations/0055_checklist_details.sql` — the three columns, their guarded parse/read/write, schema 55.
- `docs/data-model-v2.md`, `docs/using.md` — the entry modelled, and named in the guide.
