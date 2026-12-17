# Proposal

## Why

Agent writes are currently visible only in a card's history and the audit trail; they create no
Board Activity event, and neither history nor activity gives the reader a visual cue for who acted
or which agent provider the token belongs to. Personal agent setup also sits apart from the account
it belongs to in a separate Developer dialog, so it is harder to find.

## What Changes

- Agent writes through `/api/v1` record Board Activity events for every affected board, with the
  token owner as actor and the token's name as `via`; card creation, updates, moves, promotion,
  dependencies, parents, objective mapping and notes are covered.
- Card History and Board Activity render authored entries with the person's profile photo and, for
  an agent token, its name beside a provider mark (or a generic agent mark when the name is not a
  recognised provider). The token list shows the provider mark beside each token name.
- The account menu no longer offers a separate Developer entry; the Profile dialog gains Profile
  and Developer tabs, with the Developer tab holding **Machines and agents** and **Connect an
  agent**. Token writes continue to appear in the audit log as `api.write` rows naming the
  operation and token.

## Capabilities

### Modified Capabilities

- `board-model`: card history and board activity show author photos and agent provider marks; agent
  writes record and display their board-activity events.
- `admin-access`: personal token management and agent connection live under the Profile dialog's
  Developer tab; token writes are attributed in the audit log.

## Impact

- `server/operations/{items,search,shared}.ts`, `server/v1.test.ts`
- `src/components/{AgentVia,ItemPanel,BoardActivityPanel,ProfileDialog,AccountMenu,TokenPanel}.tsx`,
  `src/components/item-panel/tabs.tsx`, `src/lib/agentIcons.ts`, `src/assets/agent-icons/`
- `e2e/setup.spec.ts`, `docs/mcp.md`, `docs/using.md`, `docs/reading-a-board.md`
- `openspec/specs/board-model/spec.md`, `openspec/specs/admin-access/spec.md`
