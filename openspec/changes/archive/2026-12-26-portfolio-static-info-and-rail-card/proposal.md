# Proposal

## Why

The focused objective detail should lead with stable information about the objective — its
description and Key Results — before the live mapped initiatives and warnings. The Objectives rail
cards also need the earlier render: a full-width segmented progress bar with the done count and an
initiative-count pill, rather than a single-color progress line.

## What Changes

- Put static objective information at the top of the focused detail (`data-objective-static`:
  description and Key Results), then the rolled-up warning callout when present, then mapped
  initiatives.
- Update each Objectives rail card to: title + health pill; full-width segmented
  `StageProgressBar` over done/in-progress/not-started/backlog; and a bottom line of
  `percent% · done/total done` opposite a bordered **N Initiative(s)** count pill. Keep uniform
  compact height and the plain interaction.
- Update browser coverage, guides, AGENTS and the spec; archive and validate.

Out of scope: changing objective readings, health rules, mapping or the focused detail's specific
issue links.
