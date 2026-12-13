# Design

## Context

`beginEdit` snapshots the design — boards, flows, lanes, placements and the board itself — into `draft` by `structuredClone`, and every design action then edits the live slices in the store. `cancelEdit` restores that snapshot; `saveEdit` simply drops it. "Has anything changed?" is therefore already answerable: compare the live slices with the snapshot. Nothing maintains a dirty flag today, and several actions rebuild slices without changing their content (a rename to the same name, a settings popover committing an unchanged field), so a touched-flag would lie where a comparison does not.

## Goals / Non-Goals

**Goals:**

- Save reads disabled exactly while the design is identical to the snapshot, and enables on the first real difference — including becoming disabled again when every change is undone by hand.
- One comparison, owned beside the draft it reads, tested without a DOM.

**Non-Goals:**

- A dirty counter, a change list, or any notion of *how much* changed. The bar needs one boolean.
- Gating `saveEdit` itself. The button is the only caller; a disabled button cannot be pressed, and the action stays the idempotent "keep and exit" it is.

## Decisions

- **`draftChanged` in the store, by content.** Boards, flows, lanes and placements are compared as JSON against the snapshot, plus the board id. JSON equality is order-sensitive within each array — the order the actions themselves maintain — and insensitive to object identity, so a rebuild that changed nothing reads unchanged. Key order inside an entity is stable: updates spread existing objects, and the snapshot is a clone of them.
- **Memoised where the slices already are.** `App` already subscribes to boards, flows and lanes; it gains placements and the draft, and computes the boolean in a `useMemo` keyed on those references, passing it to the bar as a prop. The comparison runs when a design slice is replaced, not on every keystroke elsewhere on the screen.
- **Disabled means styled disabled, titled honestly.** The emerald button takes the usual `disabled:opacity-40` treatment, and its title says *"No changes to save"* while the design matches the snapshot and *"Save the layout"* once it differs — the reason travels with the control, as it does for the other disabled states in the bar.

## Risks / Trade-offs

- JSON comparison of a large board's placements (thousands of rows) runs per design-slice replacement. That is milliseconds at stress-board scale and only while editing, and the memo keeps it off unrelated renders.
- An action that replaces a slice with equal content (re-committing an unchanged lane name) reads as unchanged — which is the desired answer, and the reason content comparison won over reference or touched tracking.
