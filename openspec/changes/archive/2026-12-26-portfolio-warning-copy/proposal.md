# Proposal

## Why

The mapped initiative row counted health rules as "issues rolled up", but one rule can name
several issues; the expanded rollup then listed more issues than the count, and the word "issues"
disagreed with the app's warning vocabulary. The count should name the health warnings it counts.

## What Changes

- Change the mapped initiative row's rolled-up state from `N issues rolled up` to `N warnings`.
- Head the focused objective's warning callout **Health warnings (At risk)** / **Health warnings
  (Watch)** instead of "Rolled-up issues".
- Update unit tests, browser coverage, guides, AGENTS and the spec; archive and validate.

Out of scope: the warning rules themselves, the expanded specific-issue links, or the **Issue
rollup** progress heading.
