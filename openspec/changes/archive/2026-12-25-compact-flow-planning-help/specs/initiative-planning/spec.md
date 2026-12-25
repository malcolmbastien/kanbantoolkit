## MODIFIED Requirements

### Requirement: Forecast assumptions and refusals are stated

Forecasts SHALL make their trial count, sampled periods, fixed scope, assumption that the future
cadence resembles the window, and that dependencies are not modelled available on demand through
an info control on each forecast card rather than printing them as long always-visible notes. They
SHALL refuse below 4 periods and 3 delivered initiatives, and refuse a date not after today,
naming what is missing rather than inventing a range.

#### Scenario: Assumptions on demand

- **WHEN** a person opens a forecast card's info control
- **THEN** it states the trial count and sampled periods and that scope stays fixed with dependencies not modelled

#### Scenario: A thin or empty board

- **WHEN** fewer than 4 periods or fewer than 3 initiatives were delivered
- **THEN** both forecasts refuse with the counts that are missing
- **AND** no dates or confidence range are invented

#### Scenario: A past date

- **WHEN** the capacity date is not after today
- **THEN** the card asks for a date after today

## ADDED Requirements

### Requirement: Planning definitions and chart notes stay compact

Planning SHALL keep its delivery glossary and per-panel explanations available on demand through
an inline **Definitions** control and each panel's info control rather than as permanently
expanded blocks or long always-visible notes. **Definitions** SHALL name Committed, Delivered,
Delivery time and Forecasts.

#### Scenario: Opening Planning

- **WHEN** a person opens the Planning view
- **THEN** the delivery glossary is not expanded in the page
- **AND** activating **Definitions** shows the glossary
- **AND** each panel's info control shows that panel's explanation
