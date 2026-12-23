# Proposal

## Why

- Card types and tags can carry an icon, but an initiative kind could only choose a colour. A
  kind should offer the same icon feature so its boards and initiatives stay recognisable at a
  glance.

## What Changes

- Add an optional `icon` to `InitiativeType`, chosen and cleared beside its colour in Board
  settings' **Initiatives** tab and the template kind editor.
- Render a kind's icon in the kind's colour wherever its mark appears: kind header strips on
  initiative cards, boundary identity cards, the drawer Kind picker, card-menu Kind flyouts and
  template summaries; fall back to the colour dot when absent or unknown.
- Persist the icon on board and template initiative kinds through the server schema and
  migrations, and carry it when a board is saved as or made from a template.

Out of scope: card type and tag icons (already supported), kind colour selection and rollup.

## Capabilities

### Modified Capabilities

- `board-model`: initiative kinds carry an optional icon wherever their mark is shown, across
  settings, cards, pickers, menus and templates.

## Impact

- `src/domain/types.ts`, `src/store.ts`, `src/components/BoardSettings.tsx`,
  `src/components/TemplateEditor.tsx`, `src/components/CardParts.tsx`,
  `src/components/Card.tsx`, `src/components/BoundaryWorkflow.tsx`,
  `src/components/CardMenu.tsx`, `src/components/ItemPanel.tsx`,
  `src/components/MappedInitiativeDetails.tsx`
- `migrations/0067_initiative_type_icon.sql`, `server/workspace/*`
- `src/components/Card.test.ts`, `e2e/settings.spec.ts`, `server/workspace.test.ts`
- `AGENTS.md`, `docs/using.md`, `docs/data-model-v2.md`
