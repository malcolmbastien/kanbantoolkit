# Proposal

## Why

When a card inherited exit criteria from a parent lane, the Full checklist and the drawer listed
the criterion text without saying which column applied it. With nested columns, a card in
Column 1 could not tell whether “Dev accepted” belonged to Dev or Column 1.

## What Changes

- `CriterionState` carries the owning lane’s id and name.
- When any criterion is inherited from another lane, every row on the Full card checklist and in
  the side drawer’s Exit criteria section names the applying column (`via Dev`, title
  `Applied by Dev`); a single cell’s own list draws no repeated column name.
- Labels follow a lane rename and leave counts, ticks, order, status and moves unchanged.

Out of scope: source labels on Summary, Compact or Mini chips; changing the card checklist’s
counts or tick behaviour.

## Capabilities

### Modified Capabilities

- `board-model`: nested exit criteria name the column applying each row on Full and the drawer.

## Impact

- `src/domain/exitCriteria.ts`
- `src/components/CardParts.tsx`, `src/components/Card.tsx`, `src/components/board/LaneBox.tsx`, `src/components/ItemPanel.tsx`
- `src/domain/exitCriteria.test.ts`, `src/components/Card.test.ts`, `e2e/exit-criteria.spec.ts`
- `docs/using.md`, `docs/data-model-v2.md`, `AGENTS.md`
