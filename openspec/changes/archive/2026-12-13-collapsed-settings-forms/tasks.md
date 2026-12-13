# Tasks

## 1. The popover

- [x] 1.1 Rewrite `TypeIconSelect` in `src/components/TypeIcon.tsx` as a swatch-style popover: trigger stating the current choice, fixed panel, outside/Escape close with focus returned, `sm`/`md` sizes.

## 2. The collapsed forms

- [x] 2.1 Board settings Cards tab: **New card type** button opening the type form (colour, icon, name, Add, Cancel), closing on create or cancel.
- [x] 2.2 **New initiative kind** button opening the kind form, closing on create or cancel.
- [x] 2.3 The type edit row returns to one line: colour, icon, name, Save, Cancel.

## 3. The proof

- [x] 3.1 E2E: the forms are absent until their buttons, open focused, and close again; the icon popover picks, clears, and yields Escape to the dialog.
- [x] 3.2 Update the existing specs that drove the always-visible forms.
- [x] 3.3 `docs/using.md`: one clause where the Cards tab is introduced.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
- [x] 4.7 The touched e2e specs
