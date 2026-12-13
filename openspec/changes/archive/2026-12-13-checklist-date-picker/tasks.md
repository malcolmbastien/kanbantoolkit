# Tasks

## 1. The direct controls

- [x] 1.1 Remove the popover state, effects and panel from the checklist entry in `ItemPanel.tsx`.
- [x] 1.2 Calendar button: native date input overlaid on the icon, opening the picker directly (`showPicker` on click, guarded).
- [x] 1.3 Person button: native select overlaid on a person icon, opening the people dropdown; Nobody clears.
- [x] 1.4 A clear control beside a set due day removes it.

## 2. The proof

- [x] 2.1 E2E: set the day and the person from the row controls, see both on the entry, clear the day; assert no popover/expanded row appears.

## 3. Checks

- [x] 3.1 `npm test`
- [x] 3.2 `npm run typecheck`
- [x] 3.3 `npm run lint`
- [x] 3.4 `npm run spec:validate`
- [x] 3.5 `npm run scan`
- [x] 3.6 `npm run portable`
- [x] 3.7 `npm run build` and the drawer e2e spec
