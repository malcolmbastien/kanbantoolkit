# Proposal

## Why

A portfolio board manages objectives, key results and periods rather than cards, but its Search
view was the card Search: empty on a portfolio, with card type, person, priority, tag, stage and
signal filters and a card table that had nothing to do with the work the board manages.

## What Changes

- Give portfolio boards a dedicated objective Search view (`PortfolioSearchView` backed by pure
  `searchPortfolio`/`portfolioSearchFacets`): one row per objective across periods, columns
  Objective, Key results, Period, Progress, Health and Initiatives, and a row list on phones.
- Search objective titles, descriptions, key result statements, period names and mapped initiative
  titles, showing the matched field and excerpt.
- Replace card filters with Period and Health filters (No coverage, At risk, Watch, On track) and
  matching counts; keep the query in `boardSearch`/`?q=` and Clear filters.
- Choosing a result focuses that objective on the portfolio board, switching to its period when
  needed and selecting it in the Objectives rail.
- Update tests, guides, AGENTS and the search spec; archive and validate.

Out of scope: card Search on team and program boards, portfolio saved views, and objective editing.
