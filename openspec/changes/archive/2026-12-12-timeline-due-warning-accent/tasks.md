# Tasks

## 1. The block

- [x] 1.1 Give a span bar the inset amber ring when `dueBeforeTarget`, and expose `data-timeline-bar-due-before-target`.
- [x] 1.2 Give a target milestone the same amber ring and expose `data-timeline-milestone-due-before-target`.

## 2. The words

- [x] 2.1 Read the frozen row's date line in the warning tone when the promise is early.
- [x] 2.2 Add **due before target** to the bar's tooltip and accessible label.

## 3. The proof

- [x] 3.1 Extend `e2e/timeline.spec.ts` with the span accent, the unchanged later promise, and the tooltip words.
- [x] 3.2 Update `docs/using.md`.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run spec:validate`
- [x] 4.4 `npm run scan`
