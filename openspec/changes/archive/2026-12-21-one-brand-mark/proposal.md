# Proposal

## Why

- The product wore four different marks: the browser favicon's three staggered columns, a grid
  glyph in the app's top bars, a different recoloured columns glyph on the sign-in door, and a
  hierarchy-network icon in the public site header.

## What Changes

- Use the existing `/favicon.svg` artwork as the single Kanban Toolkit mark everywhere it appears:
  the browser tab favicon, the wide top bar beside the name, the narrow top bar's home button, the
  sign-in and first-run door, and the public site's header.
- Render that one file rather than duplicating substitute SVG paths.

Out of scope: changing any other product or navigation icons, or the site's layout and copy.

## Capabilities

### Added Capabilities

- `brand`: one shared brand mark on the favicon, the app's bars and door, and the public site.

## Impact

- `src/components/BrandMark.tsx`, `src/components/TopBar.tsx`,
  `src/components/PhoneTopBar.tsx`, `src/components/InstanceGate.tsx`
- `site/layout.html`, `site/site.css`
- `e2e/topbar.spec.ts`, `e2e/site.spec.ts`
- `docs/using.md`, `docs/public-site.md`, `docs/specs.md`
