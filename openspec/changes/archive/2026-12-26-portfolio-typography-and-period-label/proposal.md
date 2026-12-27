# Proposal

## Why

Portfolio board text read too light and relied on small size differences for hierarchy, while the
period summary's fixed-width focus-label slot left a visible gap between **Current period** and
the period picker.

## What Changes

- Move the period summary focus label directly above the period picker on the same left edge,
  removing the reserved horizontal gap while keeping the picker stable when the period changes.
- Strengthen portfolio typography and step it by size: focused objective title 18px bold, rail
  titles 15px bold, mapped-initiative titles 13px bold, body prose 13px medium, meta labels and
  chips bold, and bold period time/health counts.
- Update e2e coverage, guides, AGENTS and the initiative-hierarchy spec.

Out of scope: team and program board typography, and the portfolio Search view.
