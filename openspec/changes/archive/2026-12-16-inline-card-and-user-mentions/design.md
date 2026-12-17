# Design

## Stored markdown

A reference is a standard Markdown link with an app-private scheme and the stable id URL-encoded:

- Card: `[Fallback title](card:<item-id>)`
- Teammate: `[Fallback name](user:<user-id>)`

The label is readable text for exports and missing targets; the id is what renders the current
title/name and what derives backlinks. No workspace schema or sync change is needed: the token is
part of the description string that already syncs. Comments keep their existing `@Name` text plus
`mentions` ids so old comments and server mention reads stay unchanged.

## Rendering and editing

`renderMarkdown` turns reference links into `span[data-card-ref]` / `span[data-user-mention]`
instead of external anchors, after HTML-escaping the label. The TipTap editor adds two inline atom
nodes whose React node views resolve the id against the current workspace, draw the chip (`#Title`
or `@Name`), and fall back to the stored label when the target is gone. `htmlToMarkdown` serializes
those spans back to the private links.

The editor watches the token before the caret, like the comment composer does. `@` offers
teammates and `#` offers cards other than the card being edited; `#` at the start of a line is
ignored while it can be a heading shortcut, so `# ` still makes a heading. Both pickers use a fixed
listbox above the drawer, keyboard navigation, and insert a chip plus a trailing space.

## Derived connections

`cardReferenceReading` scans description tokens: outgoing references resolve to items, incoming
references group the source items that name this one and keep the cleaned matching sentence. The
Relationships face renders them with the existing row style; opening a row or clicking a chip uses
the panel’s existing board-aware navigation. Nothing is written to the graph or derived state.

## Description tags and My work

`userMentionsIn` reads `user:` tokens from a description. `mentionsFor` synthesizes a stable
`description-mention` mention entry per card for each tagged person, using the latest description
edit as its time and the matching sentence as its snippet. My work marks the row’s source as
Description, opens the card on Overview, and dismisses it through the existing browser-local key.
Comments continue to contribute their own mention entries unchanged.

## Search

Description search and excerpts run through `displayReferences`, which substitutes `#current
title` / `@current name` (or the stored fallback) for the private links, so a stored id is never
shown in a result and the query matches what the rendered description says.
