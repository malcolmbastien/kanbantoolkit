# Design

## Context

`IssueType` is `{ id, name, color }` everywhere: the minimal localStorage record, the server's `issue_types` rows, and the workspace document the client validates with `parseIssueType`/`canonicalIssueType`. The type's name is drawn in the card face's chip (four renderings in `Card.tsx`), in the drawer's type button and menu, and beside a colour dot in Board settings. Colour already travels as a validated vocabulary value with a preset picker (`ColorSwatches`); an icon extends the same "label + colour" rule with an optional third, purely presentational field.

## Goals / Non-Goals

**Goals:**

- A type's icon is settable where its name and colour already are — Board settings, Cards tab, editing and creating — and reads beside the name everywhere the name is the type's label.
- One curated vocabulary of glyphs, shared by the client picker and the server's validation, so a stored key can never name a glyph the app cannot draw.
- Old workspaces, imports and databases without an icon read exactly as before.

**Non-Goals:**

- Icons for initiative kinds, tags or boards. Only the card type is read beside its name on the card face.
- Free-form glyphs, emoji or uploads: a key into the curated set, rendered by Lucide, which the app already ships.
- A dashboard tile or filter for icons. Nothing is derived from the icon.

## Decisions

- **Keys in the domain, glyphs in the client.** `src/domain/typeIcons.ts` holds the key list and labels as pure data — importable by the server's vocabulary validation without dragging a component bundle into it. `TypeIcon.tsx` maps each key to its Lucide component and renders nothing for an absent or unknown key, which is also the defensive answer for a workspace written by a newer build.
- **The server strips an unknown key rather than refusing the document.** `parseIssueType` already repairs a missing colour to the default slate; an unrecognised icon is dropped the same way, so one unknown glyph cannot make a whole workspace unreadable. A key the picker offers always validates.
- **Migration 0053, required at the door.** Following 40–52, `issue_types.icon` is nullable and `REQUIRED_SCHEMA` rises to 53: a database without the column has nowhere to keep a chosen icon, so writes are refused rather than silently dropping it. The client field stays optional, so no `PERSIST_VERSION` bump — absent reads as no icon.
- **The selector mirrors `ColorSwatches`.** A second line in the type's edit row (and under the new-type row): a "None" choice plus one button per glyph, `aria-pressed`, labelled by the glyph's name. Inline rather than a popover, because the settings dialog already scrolls and a fixed panel would need the positioning care `ColorSwatches` carries for a one-row control; the edit row is opened deliberately, so the space is there.
- **Colour carries the icon.** On the card face the glyph inherits the chip's tinted text colour; in the type menu it takes the type's own colour, as the dot does. The dot stays — the swatch is the colour's statement, the icon the name's companion, and the existing swatch reading is unchanged.
- **Seed the obvious glyphs.** The demo's Bug, User Story, Epic, Spike and Task carry theirs, so the demo — and the e2e that reads it — shows the reading without a settings detour.
- **The bar swap is presentational.** Same handlers, same permissions (`board.design` / `board.settings`), same narrow-window menu — only order and words change: **Edit layout** before **Board settings** everywhere the pair appears, palette included.

## Risks / Trade-offs

- Seventeen glyphs is a judgement call. Too few frustrates; a full Lucide catalogue in a settings row would bury the row. The set covers the types teams actually name, and the key list is one array to extend.
- A chip with an icon is wider. At Mini the chip is already the tile's widest element in places; the icon is 11px and the name truncates as before, so the cost is a few pixels where a glyph was asked for.
- An unknown key stripped at import loses that one choice silently. The alternative — refusing the workspace — costs far more for far less.
