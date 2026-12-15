# Tasks

- [x] 1. The preference as a pure rule in `src/domain/theme.ts`: three answers, System the default, an unknown stored value follows the device, the stepping order. Verified by `theme.test.ts`.
- [x] 2. The theme outside React in `src/lib/theme.ts`: its own storage key, applied as a class before the first render, in step with the device and with another tab. Verified by `e2e/theme.spec.ts` (device, reload, device change on System and on Light).
- [x] 3. The dark palette in `src/dark.css`: every colour step redefined under `.dark`, elevation by lightness. Verified by the rendered contrast audit over the board at four levels, the drawer, the dialogs and each view.
- [x] 4. Name the roles one variable could not serve twice: `surface`, `solid-*`, `ground`, `scrim`, each value-identical in the light theme. Verified by the existing e2e suite in the light theme.
- [x] 5. A script-computed colour carries a light and a dark answer (`themed`, `tintOn`, `softChipColors`), mixed onto the dark surface. Verified by `legibility.test.ts`: the soft-chip floor in both themes, and `DARK_SURFACE` against `dark.css`.
- [x] 6. Colours that were written as hex in a component follow the theme: chart axes and labels, the progress bar's backlog tail, a connection's start, a derived timeline bar. Verified by the contrast audit on Flow, Timeline and the board.
- [x] 7. The control: `ThemeToggle` in the top bar and in More, three commands in the palette. Verified by `e2e/theme.spec.ts` (stepping, accessible name, palette).
- [x] 8. The ground before the script runs, within the content-security policy. Verified by `e2e/theme.spec.ts` (a dark device is dark with nothing chosen).
- [x] 9. The choice stays out of the workspace. Verified by `e2e/theme.spec.ts`: reset keeps it, and the persisted workspace does not contain it.
- [x] 10. Document the appearance in `docs/using.md`. Verified by `npm run docs:check`.
- [x] 11. Run `typecheck`, `lint`, `test`, `spec:validate`, `scan`, `portable`, `build`, `docs:check` and the e2e suite; archive the change.
