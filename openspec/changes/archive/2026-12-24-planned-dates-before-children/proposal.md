# Proposal

## Why

An initiative's Relationships tab reads its rollup, progress and plan as one management reading,
but **Planned dates** currently sits after the direct-children list. Moving it above the children
keeps **Rolls up to**, **Progress below** and **Planned dates** together before the work breaks down.

## What Changes

- Move **Planned dates** directly after **Progress below** and above **Breaks down into** on an
  initiative's Relationships tab.
- Keep **Breaks down into** followed by **Everyone involved**, then dependencies and the sections
  below.

Out of scope: cards, which have no **Progress below**, **Planned dates** or **Breaks down into**
section; the contents of any section are unchanged.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: an initiative's Relationships tab orders Progress below, Planned dates,
  Breaks down into, then Everyone involved.
