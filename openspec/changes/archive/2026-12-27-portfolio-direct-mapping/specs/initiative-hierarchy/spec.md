## ADDED Requirements

### Requirement: Portfolio objectives map and unmap eligible initiatives directly

With `objective.write`, each portfolio objective SHALL offer **Map an initiative** and remove a
mapped initiative directly while reading, as well as inside Edit objectives. The picker SHALL
select active root initiatives only. Mapping SHALL set objective attribution only; the portfolio
SHALL NOT set or clear parent relationships.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped initiative and its mapped count
- **AND** the mapping survives a reload

#### Scenario: Removing a mapping

- **WHEN** a writer removes a mapped initiative from an objective
- **THEN** the objective no longer serves it
- **AND** its parent relationship is unchanged

#### Scenario: A read-only viewer

- **WHEN** a user without `objective.write` reads a portfolio board
- **THEN** the mapping and removal controls are not offered

### Requirement: Portfolio mapping explains ineligible candidates

The objective mapping picker SHALL explain that nested initiatives inherit their parent’s
objective. A search matching a nested initiative SHALL show it disabled with **Nested under
&lt;root&gt; — map &lt;root&gt; instead**; archived and already-mapped matches SHALL appear
disabled with their reason.

#### Scenario: Explaining a nested match

- **WHEN** the search names a nested initiative
- **THEN** it appears disabled with **Nested under &lt;root&gt; — map &lt;root&gt; instead**
- **AND** it cannot be chosen from the picker
