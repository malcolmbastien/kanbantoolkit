# Proposal

## Why

Today's first pulse tile counts every open assigned issue, so **All issues** read like a separate
category rather than the full open list. The **Start** column is less useful than the other table
facts and makes the My work and Watched cards tables wider.

## What Changes

- Rename the **All issues** tile, summary and filter way-back control to **Open issues**.
- Remove the **Start** column and planned-start values from the My work and Watched cards tables;
  keep the default My work order by planned start with undated work last.

## Capabilities

### Modified Capabilities

- `workspace-today`: the base pulse tile is **Open issues** and Today omits the Start column.
