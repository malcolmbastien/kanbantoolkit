## Purpose

Defines what an instance records about its own periodic work and what an administrator can read from
the health screen.

## ADDED Requirements

### Requirement: A job's last run is recorded

Each periodic job SHALL record when it last started, when it last finished, whether it succeeded or
failed, and the failure's message. A failure to record SHALL NOT stop the job. The admin health
reading SHALL include one entry per recorded job.

#### Scenario: A failing job

- **WHEN** a job throws
- **THEN** its row says `failed` with the message
- **AND** the job still runs again on its next tick

#### Scenario: A job that has never run

- **WHEN** no run has been recorded for a job
- **THEN** the health reading lists no invented entry for it

### Requirement: Admin health includes operational readings

The admin health response SHALL include the recorded jobs, the webhook pending and failed counts with
the last update, the database page size in bytes, and the newest file backup when the runtime keeps
file backups. The public health endpoint SHALL remain limited to reachability and the version.

#### Scenario: An instance with no deliveries

- **WHEN** no webhook has been delivered
- **THEN** the reading says zero pending and zero failed
- **AND** it does not fail for the empty table

### Requirement: Logs are structured and redacted

A server log line SHALL be one JSON object naming its level, event and time, and SHALL carry a
request or job id where one exists. It SHALL NOT contain a password, secret, token, cookie,
authorization value, email address, client address or a request body. `LOG_FORMAT=text` SHALL produce
a human-readable line instead.

#### Scenario: A failed request

- **WHEN** a route throws
- **THEN** one error line names the method, the path (without the query) and the request id
- **AND** the response carries the same id in `x-request-id`

#### Scenario: A field that is a credential

- **WHEN** a caller logs an object containing `password` or `token`
- **THEN** the line says `[redacted]` for that value
