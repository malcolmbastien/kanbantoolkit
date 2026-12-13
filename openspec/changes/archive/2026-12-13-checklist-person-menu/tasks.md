# Tasks

## 1. The menu

- [x] 1.1 Replace the overlay select in the checklist entry row with a button (avatar when assigned, person icon otherwise) opening a fixed menu: Nobody row, people sorted by name with `PersonAvatar` slots, tick on the current assignee, former-member row when the assignee has left.
- [x] 1.2 Dismissal like the swatch panels: outside press, scroll/resize, capture-phase Escape returning focus to the button.
- [x] 1.3 Remove the separate assignee initials chip; the button is the read-back.

## 2. The proof

- [x] 2.1 E2E: assign from the menu (avatar appears on the control), reopen and clear via Nobody.
- [x] 2.2 Visual check of the open menu aligned beside the drawer.

## 3. Checks

- [x] 3.1 `npm test`
- [x] 3.2 `npm run typecheck`
- [x] 3.3 `npm run lint`
- [x] 3.4 `npm run spec:validate`
- [x] 3.5 `npm run scan`
- [x] 3.6 `npm run portable`
- [x] 3.7 `npm run build` and the drawer e2e spec
