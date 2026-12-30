# Design

`WorkspaceTitle` in `src/components/WorkspaceShell.tsx` renders the heading as a compact heading
with a 28px neutral mark tile and the title text. The tile carries a `data-title-icon` kind
(`boards`, `templates`, `today`, `files`, `settings`, `category`, `unfiled`, `label`) and is
`aria-hidden`. BoardWorkspace selects its mark from the active selection: a label uses a Tag icon
plus the label's palette colour dot, a category uses Building2, Unfiled uses FileText, Templates
uses LayoutTemplate and All boards uses LayoutGrid. Today, Files and Workspace settings use their
rail marks. Subtitles stay aligned with the title text rather than the icon tile.
