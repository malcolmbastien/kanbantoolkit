# Tasks

## 1. The vocabulary

- [x] 1.1 Add `icon` to `IssueType` and the curated key list in `src/domain/typeIcons.ts`.
- [x] 1.2 Add `TypeIcon` (key to Lucide glyph, nothing for absent/unknown) and the settings selector in `src/components/TypeIcon.tsx`.
- [x] 1.3 Seed the demo's Bug, User Story, Epic, Spike and Task with their glyphs.

## 2. Persistence

- [x] 2.1 Migration `0053_issue_type_icon.sql` and `REQUIRED_SCHEMA` 53, with the schema comment.
- [x] 2.2 Server: validate a known icon key in `parseIssueType`, carry it in `canonicalIssueType`, read it in `issueTypeFrom`, write it in `addVocabulary`.
- [x] 2.3 Store: `addIssueType` takes the optional icon; editing clears it with `undefined`.

## 3. The surfaces

- [x] 3.1 Board settings, Cards tab: the selector when editing a type and when defining a new one; the chosen icon beside the name in the list.
- [x] 3.2 Card face: the icon in the type chip at every detail level, and in the pip comparison.
- [x] 3.3 Drawer: the icon in the type button and menu, in the type's colour.

## 4. The bar

- [x] 4.1 TopBar: **Edit layout** before **Board settings** in the bar and the More menu, with the new titles.
- [x] 4.2 Command palette: the action reads **Edit layout**.
- [x] 4.3 Update the e2e helpers and assertions that name the old controls.

## 5. The proof

- [x] 5.1 Unit: the icon round-trips the store and the server vocabulary (known kept, unknown dropped).
- [x] 5.2 E2E: a seeded icon on the card face and in the type menu; the selector setting and clearing an icon in Board settings.
- [x] 5.3 Docs: `using.md`, `reading-a-board.md`, and the type rule in `AGENTS.md`.

## 6. Checks

- [x] 6.1 `npm test`
- [x] 6.2 `npm run typecheck`
- [x] 6.3 `npm run lint`
- [x] 6.4 `npm run spec:validate`
- [x] 6.5 `npm run scan`
- [x] 6.6 `npm run portable`
- [x] 6.7 `npm run build` and the touched e2e specs
