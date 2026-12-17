## ADDED Requirements

### Requirement: A new description tag reaches the notification layer

A teammate newly tagged with `@` in a card description SHALL emit one `item.mentioned` event
naming that teammate, available to webhooks, the inbox for watchers and the email digest. Saving
the same description again SHALL NOT notify again; removing and re-adding a tag SHALL. Description
card references searched or listed through the API SHALL resolve current target titles, never ids.

#### Scenario: One tag, one mention event

- **WHEN** a description gains a tag for a teammate who was not tagged there before
- **THEN** one `item.mentioned` event names that teammate
- **AND** saving the same description again emits no second mention

#### Scenario: A description tag reaches the digest

- **WHEN** the digest period includes a new description tag naming the reader
- **THEN** the message lists it under “You were mentioned” as a description mention

#### Scenario: API search reads the current target title

- **WHEN** a referenced card is renamed and another card’s description is searched or listed
- **THEN** the source card matches the new title and shows no stored id
