## ADDED Requirements

### Requirement: Planning organises its readings into URL-addressable sections

Planning SHALL group its readings into **Plan**, **Open initiatives** and **History** tabs with
the header readings, window, category and Definitions above them. The active section SHALL be in
the URL with **Plan** as the silent default, and an unknown section SHALL fall back to Plan.

#### Scenario: Switching Planning sections

- **WHEN** a person chooses **History** on Planning
- **THEN** the history readings show and the URL names `section=history`
- **AND** reloading restores that section

### Requirement: Forecast scope is a selectable view of committed open initiatives

Planning SHALL provide an inline scope chooser for the committed open initiatives used by the
forecast: the default is all committed open initiatives in scope, and a person may select a
subset, clear all or restore all. The chosen scope SHALL NOT be stored on the initiative.

#### Scenario: Narrowing the forecast

- **WHEN** a person opens **Change scope** and clears one open initiative
- **THEN** the forecast's remaining count drops by one
- **AND** **Select all** restores every committed open initiative and **Clear** produces a no-scope refusal

### Requirement: Planning compares initiative targets with historical delivery

Planning SHALL read an initiative's target end date, falling back to its due date, and compare it
with the window's p50/p85 delivery reference to classify open initiatives as On track, Tight, At
risk, Past target, No target or Unassessed. It SHALL show a target-date risk summary and planning
gaps for open initiatives needing a target, work below, commitment or a past p85 reference.

#### Scenario: Target risk on the Plan tab

- **WHEN** a committed open initiative's target date is after p85
- **THEN** it counts as On track; between p50 and p85 as Tight; before p50 as At risk; and a target
  already gone as Past target

#### Scenario: Missing target or work

- **WHEN** an open initiative has no target date or no leaves below it
- **THEN** Planning lists that gap in **Planning gaps**

### Requirement: Planning compares capacity with targeted demand

Planning SHALL show targeted demand for the next four four-week periods against the delivered
initiatives' p50–p85 capacity per period from the selected window and scope, marking periods over
or near capacity. Demand SHALL count committed open initiatives whose target day falls in that
period.

#### Scenario: Demand exceeds capacity

- **WHEN** more committed open initiatives target a future period than its demonstrated p85
  capacity
- **THEN** that period is marked **Over capacity**

### Requirement: Open initiatives reads targets, risk, age and commitment balance

The **Open initiatives** section SHALL show a sortable open list with category, stage, progress,
target date, likely finish and risk status, plus **Initiative age by stage** and **Commitments vs
deliveries** charts. Age SHALL use time since commitment with delivery p50/p85 bands; commitments
and deliveries SHALL use the window's periods with an open-WIP line.

#### Scenario: Reading open initiatives

- **WHEN** a person opens the **Open initiatives** section
- **THEN** sorting by target date, risk or oldest works and the two planning charts render
- **AND** clicking an initiative or age dot opens its drawer

### Requirement: History shows delivery trends and capacity

The **History** section SHALL keep throughput by period with a demonstrated-capacity line, add a
delivery-time-by-period range chart, keep the delivery-time distribution and delivered list, and
keep every period's numbers available in the tables.

#### Scenario: Reading delivery trends

- **WHEN** a person opens **History**
- **THEN** delivery time by period shows its boxes, median and p85 lines
- **AND** the throughput chart carries its capacity line
