# Design

`src/index.css` adds `--text-display: 24px` to the `@theme` type scale and the phone override keeps
that display size while its lower steps grow as before. `src/lib/utils.ts` registers `display` in
the tailwind-merge font-size group, and `legibility.test.ts` includes it in the scale-preservation
check.

`WorkspaceTitle` in `src/components/WorkspaceShell.tsx` switches from `text-heading` to
`text-display`, and its hidden-from-AT mark tile grows from 28px to 32px with 16px caller icons.
Every Workspace Home page — default view, category, label, archived boards and Templates — plus
Today, Files and Workspace settings shares that component, so they all receive the same lead size.
