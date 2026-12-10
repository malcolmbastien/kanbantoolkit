# Design

## Context

The webhook dispatcher is shared by a Node timer and a Worker cron. The portable runtime has no
transparent DNS control, so the destination rule works on the URL: scheme, credentials, hostname and
IP literal. `dispatchDue` can be handed a `fetch` for tests. The profile picture is stored by
`readAvatar` and rendered by `PersonAvatar`; the app's CSP already allows only `'self'` and `data:`.

## Goals / Non-Goals

**Goals:**

- Refuse the common SSRF shapes before a request leaves the process, and recheck every redirect.
- Keep a local receiver possible with one explicit switch.
- Keep profile pictures same-origin or embedded, and load them without a referrer.
- Document the CSV formula trade-off without changing export bytes.

**Non-Goals:**

- A transport that pins the resolved IP and the TLS name (rebinding-proof). Documented as residual.
- Allowlisting external avatar hosts or relaxing the CSP.
- Escaping spreadsheet formulas in exports.

## Decisions

- **Validate on save and on dispatch.** Saving gives the administrator the reason immediately;
  dispatching catches a row written before the rule existed, or changed underneath it.
- **Manual redirects.** `redirect: 'manual'` plus a hop ceiling means a public receiver cannot bounce
  the request to `127.0.0.1` or a metadata address.
- **Cancel, do not read, the response.** The dispatcher needs the status and headers only, so a
  receiver cannot make the instance buffer an unbounded body.
- **Same-origin paths only for pictures.** The CSP already refuses an external image, so accepting
  one would store a value that cannot render. `referrerPolicy="no-referrer"` is belt and braces.
- **Faithful CSV.** An export is a copy; prefixing a value would make it disagree with the board.

## Risks / Trade-offs

- **DNS rebinding remains possible.** A name can resolve public at the check and private at the
  connect. Closing it needs a custom transport the portable core does not have; the IP-literal and
  redirect checks remove the ordinary cases, and `docs/webhooks.md` says what remains.
- **An existing external avatar stops being accepted on the next save.** It was already blocked by
  the CSP from rendering, so the change makes the stored value honest.
