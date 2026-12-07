# Design

## Context

`boardAttention` chooses its population from the board: a team board reads its cards, a coordination board reads its initiatives. `ManagementDashboard` then rendered the Initiatives table and a separate attention table unconditionally, so a coordination board showed the same initiatives twice. `initiativeHealth` labelled the staleness rule `still Nd` while `attention` labelled the signal `Stale`.

## Goals / Non-Goals

**Goals:**

- Use **Stale** consistently for the condition, with the age where it helps.
- Remove the duplicate initiative list without losing the attention counts or filters.
- Keep the team board's separate card review list.

**Non-Goals:**

- Changing any threshold or rule.
- Renaming the card face's `Nd in lane` age reading.
- Adding a saved filter or a second attention vocabulary.

## Decisions

- **Stale is the state; days are the measure.** `initiativeHealth` becomes `Stale Nd`, matching the attention tile and card signal. `Nd in lane` remains a plain age chip on the card face; it does not name the state, so it does not compete with **Stale**.
- **The population decides the dashboard shape.** `attention.population === 'initiatives'` means the attention rows and the initiative rows are the same set. The band moves above the Initiatives table and filters it by signal key. The attention table is rendered only when the population is `cards`.
- **The All tile is the way back, and its count matches what it shows.** On a coordination board it counts every initiative in the table; on a team board it counts every card with a signal, which is the review list it opens.
- **The summary follows the filter.** An unfiltered coordination band says how many initiatives need a look; a filtered one says `Blocked · 2 of 4 initiatives`. A team band keeps its existing item wording.
- **No new state.** `attentionFilter` is the existing view state; the filtered rows are derived on each render.

## Risks / Trade-offs

- The attention band now appears before the Initiatives table on coordination boards. That is the reading order the filter needs; the team dashboard keeps its table-first order because the populations differ.
- Healthy initiatives remain in the unfiltered table, while the tiles count only those with signals. The summary says how many need a look; **All initiatives** says how many exist.
