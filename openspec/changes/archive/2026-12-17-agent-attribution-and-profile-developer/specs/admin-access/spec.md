## ADDED Requirements

### Requirement: Personal developer tools live under Profile

The signed-in person's account menu SHALL offer Profile and SHALL NOT offer a separate Developer
entry. The Profile dialog SHALL provide Profile and Developer tabs; the Developer tab SHALL contain
**Machines and agents** token management and **Connect an agent**. The token list SHALL show a
provider or generic agent mark beside each token name.

#### Scenario: Opening the Developer tab

- **WHEN** a signed-in person opens Profile and selects the Developer tab
- **THEN** the dialog shows Machines and agents and Connect an agent
- **AND** the account menu has no separate Developer entry

#### Scenario: Revoking a token from Profile

- **WHEN** a person revokes a token in Profile → Developer
- **THEN** the token is revoked through the existing token endpoint

### Requirement: Token writes are named in the audit log

Every write through `/api/v1` SHALL write an `api.write` audit row naming the token's owner as actor,
the operation, the target item and the token id or name, while never storing the token secret.

#### Scenario: Agent card update is audited

- **WHEN** a token updates a card through `/api/v1`
- **THEN** an `api.write` audit row names the owner, the `item.update` operation, the item and the token
