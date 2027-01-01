# Design

`src/domain/manual.ts` is the single pure source for groups, pages, image keys, inline wiki-link
parsing and index search. A unit test checks unique ids, every page's group, every `[[link]]`
target, coverage of the important views and search fallback.

`src/components/Manual.tsx` is a lazy chunk mounted by `Overlays` when `openManual()` fires
`MANUAL_EVENT`; the top bar, phone More menu, account menu and command palette only import the tiny
event helper. The modal uses `useDialogFocus` for Escape, focus trapping and focus return, with the
scrim closing on press. Its grid is `16rem / minmax(0, 1fr)` on a wide window and collapses to an
index strip over the page on a phone. The left column groups index buttons and filters them with
`manualPagesMatching`; the right column renders blocks, converts wiki links to in-modal buttons and
keeps a small history for Back.

Images are imported from `site/img` by a `Record<ManualImageKey, string>` map, so Vite fingerprints
them under the app's own origin instead of copying a second screenshot library, and they are only
requested when a page with a `<figure>` is drawn. The shortcuts page renders the same `SHORTCUTS`
groups as the shortcut sheet and offers a button that closes the manual before opening that sheet.
