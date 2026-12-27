# Proposal

## Why

The scheduling lens and cascade count calendar days today. Teams that plan by working days need
weekends left out of durations, successors, float and cascade shifts without changing stored
dates or hiding the calendar's weekend columns.

## What Changes

- Add pure `timelineCalendar.ts` working-day arithmetic (weekend detection, next working day,
  working-day offsets, working days in a window and distance).
- Add an **Exclude weekends from scheduling** setting (`tlweekdays`, saved in timeline views) that
  makes the critical-path pass and cascade use working-day arithmetic: weekend starts normalize to
  the next working day, wait boundaries skip weekends, float counts working days and cascade shifts
  unstarted dependents to the next working day.
- Leave stored target dates unchanged and keep the calendar columns/display as they are.

Out of scope: visual hiding of weekend columns, configurable week start and fiscal-year labels.
