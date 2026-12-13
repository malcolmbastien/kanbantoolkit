import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { describeError } from './convert.ts'
import { readExport } from './read.ts'
import type { KzExport, KzManifestEntry } from './types.ts'

/**
 * The two commands that talk to a running instance: `einspielen` posts the converted workspace file,
 * `anhaenge` puts the files of the export on the cards. Both can be run again; `anhaenge` loads only
 * what the instance does not have yet.
 *
 * The token comes from the environment (`KT_TOKEN`), is sent in one header and is never part of a
 * message: an error from the network layer may quote request headers, so it is reduced to a fixed
 * word before anything is printed. Neither are file names printed or reported; they travel in the
 * upload only. A reason is a fixed word, a status code or a code the route documents.
 */

/** What one file needs to get to a card. */
export interface UploadJob {
  /** The attachment's id on the instance: `kz-att-<attachment_id>` or `kz-desc-<card_id>`. */
  id: string
  /** The card: `kz-card-<card_id>`. */
  itemId: string
  fileName: string
  /** Absolute path of the file. */
  path: string
  contentType?: string
  /** What the file must hash to; it is checked before anything is sent. */
  sha256?: string
  /** The card's creation time, in epoch milliseconds; absent when the card has no readable one (the upload then leaves the field out). */
  createdAt?: number
  /**
   * Set when there is nothing to send: no file, a card that was not converted, or a second entry for an
   * attachment id that another entry already stands for (`duplicate`, counted as failed). Counted, not tried.
   */
  skip?: 'noFile' | 'noCard' | 'duplicate'
}

type Outcome = 'uploaded' | 'alreadyThere' | 'noFile' | 'noCard'

export interface UploadResult {
  uploaded: number
  alreadyThere: number
  noFile: number
  noCard: number
  failed: { id: string; reason: string }[]
  /** The attachment ids per outcome (a failed one is in `failed`). */
  ids: Record<Outcome, string[]>
  /** The card ids per outcome. */
  cards: Record<Outcome | 'failed', string[]>
  /** Set when the run ended early because every further upload would fail the same way. */
  stopped?: { reason: string; notTried: number }
}

export interface Target {
  url: string
  token: string
}

/** Where a command writes its lines; the defaults are the console. */
export interface Deps {
  fetchFn?: typeof fetch
  /** How the commands wait; the default is a timer. Tests pass one that does not sleep. */
  sleep?: (ms: number) => Promise<void>
  out?: (line: string) => void
  err?: (line: string) => void
}

/** The largest file a card takes (the server's limit) and the longest file name. */
const MAX_BYTES = 25 * 1024 * 1024
const MAX_NAME = 255
const REQUEST_MS = 5 * 60 * 1000
/** Codes of the API's error body that may appear in a reason. Nothing else from a response is quoted. */
const KNOWN_CODES = new Set(['checksum_conflict', 'conflict', 'checksum_mismatch', 'too_large', 'not_found', 'invalid', 'not_empty'])

class TargetError extends Error {}

/**
 * The instance's address without a trailing slash. `https://` always; `http://` only for `localhost`
 * and `127.0.0.1`, so a token never crosses a network in clear text. Throws a message naming `--url`.
 */
export function checkUrl(value: string): string {
  const refuse = () => new TargetError('--url must be https://, or http:// for localhost or 127.0.0.1 only; no user name or password in it')
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw refuse()
  }
  const local = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
  if ((url.protocol !== 'https:' && !local) || url.username || url.password) throw refuse()
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

const sha256Of = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')

const ms = (iso: string): number | undefined => {
  const at = Date.parse(iso)
  return Number.isFinite(at) ? at : undefined
}

/** `path` below `dir`, or `null` when it would leave it. */
function inside(dir: string, path: string): string | null {
  const full = resolve(dir, path)
  const rel = relative(resolve(dir), full)
  return rel === '' || isAbsolute(rel) || rel.split(sep)[0] === '..' ? null : full
}

/**
 * The jobs of one run. Every manifest entry becomes a job: with a file it is an upload, without one
 * (or with a path that leaves `attachmentsDir`) it is marked `noFile`, and when its card was not
 * converted it is marked `noCard`. An attachment a converted card lists that the manifest does not
 * know is marked `noFile`. Every file `<oversizedDir>/<card_id>.html` becomes the job `kz-desc-<card_id>`.
 *
 * `cardIds` are the cards that were imported; `attachmentsDir` is the export's `anhaenge/` folder
 * (the manifest's paths are relative to it). Jobs that are marked carry no file name.
 */
export function planUploads(exp: KzExport, cardIds: Set<number>, oversizedDir: string, attachmentsDir: string): UploadJob[] {
  const cards = new Map(exp.cards.map((card) => [card.id, card]))
  const converted = (id: number) => cardIds.has(id) && cards.has(id)
  const createdAt = (id: number) => {
    const card = cards.get(id)
    return card ? ms(card.times.createdAt) : undefined
  }
  const stamp = (id: number) => {
    const at = createdAt(id)
    return at === undefined ? {} : { createdAt: at }
  }
  const marked = (id: string, cardId: number, skip: 'noFile' | 'noCard' | 'duplicate'): UploadJob => ({
    id,
    itemId: `kz-card-${cardId}`,
    fileName: '',
    path: '',
    ...stamp(cardId),
    skip,
  })

  // One entry stands for an attachment id: the one whose card was converted, then the one with a file,
  // then the first. Every other entry with that id is a `duplicate`, so each entry is counted once.
  const rank = (entry: KzManifestEntry) => (converted(entry.cardId) ? 2 : 0) + (entry.path !== null ? 1 : 0)
  const entries = new Map<number, KzManifestEntry>()
  const dropped: KzManifestEntry[] = []
  for (const entry of exp.attachments) {
    const earlier = entries.get(entry.attachmentId)
    if (!earlier) entries.set(entry.attachmentId, entry)
    else if (rank(entry) > rank(earlier)) {
      entries.set(entry.attachmentId, entry)
      dropped.push(earlier)
    } else dropped.push(entry)
  }

  const jobs: UploadJob[] = []
  for (const entry of dropped) jobs.push(marked(`kz-att-${entry.attachmentId}`, entry.cardId, 'duplicate'))
  for (const entry of entries.values()) {
    const id = `kz-att-${entry.attachmentId}`
    if (!converted(entry.cardId)) {
      jobs.push(marked(id, entry.cardId, 'noCard'))
      continue
    }
    const path = entry.path === null ? null : inside(attachmentsDir, entry.path)
    if (path === null) {
      jobs.push(marked(id, entry.cardId, 'noFile'))
      continue
    }
    jobs.push({
      id,
      itemId: `kz-card-${entry.cardId}`,
      fileName: entry.fileName,
      path,
      ...(entry.contentType ? { contentType: entry.contentType } : {}),
      ...(entry.sha256 ? { sha256: entry.sha256 } : {}),
      ...stamp(entry.cardId),
    })
  }

  const listed = new Set(entries.keys())
  for (const card of exp.cards) {
    if (!cardIds.has(card.id)) continue
    for (const attachment of card.attachments) {
      if (listed.has(attachment.id)) continue
      listed.add(attachment.id)
      jobs.push(marked(`kz-att-${attachment.id}`, card.id, 'noFile'))
    }
  }

  const names = existsSync(oversizedDir) ? readdirSync(oversizedDir).sort() : []
  for (const name of names) {
    const match = /^(\d+)\.html$/.exec(name)
    if (!match) continue
    const cardId = Number(match[1])
    const id = `kz-desc-${cardId}`
    if (!converted(cardId)) {
      jobs.push(marked(id, cardId, 'noCard'))
      continue
    }
    const path = join(oversizedDir, name)
    jobs.push({
      id,
      itemId: `kz-card-${cardId}`,
      fileName: 'beschreibung-original.html',
      path,
      contentType: 'text/html',
      sha256: sha256Of(readFileSync(path)),
      ...stamp(cardId),
    })
  }
  return jobs
}

/* ---- Talking to the instance --------------------------------------------------------------- */

/** What an answer means for a run: go on with this one, or end the run because they will all fail. */
type Verdict = { stop: string } | { status: number; code?: string }

const STOP_TOKEN = 'Die Instanz hat das Token abgelehnt (401). KT_TOKEN prüfen.'
const STOP_SCOPE = 'Das Token darf das nicht (403, scope_required). Es braucht die Rechte items:read und items:write.'
const STOP_ROLE = 'Der Besitzer des Tokens darf das in dieser Instanz nicht (403, role_forbidden). Er braucht eine Rolle, die Karten ändern darf (Editor oder Administrator).'
const STOP_FORBIDDEN = 'Die Instanz verweigert den Zugriff (403).'
const STOP_NOT_READY = 'Die Instanz ist noch nicht bereit (503, sie migriert oder hat keine Datenbank); später noch einmal versuchen.'
const STOP_STORE = 'Die Instanz hat keinen Dateispeicher eingerichtet (attachments are not configured); es kann nichts hochgeladen werden.'

/**
 * What an error body says, as far as this tool uses it: the `code`, and the `message` only to tell two
 * answers apart that share a code. Neither is ever printed; every text the commands print is fixed here.
 */
async function bodyOf(response: Response): Promise<{ code?: string; message?: string }> {
  try {
    const error = ((await response.json()) as { error?: { code?: unknown; message?: unknown } })?.error
    return {
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
      ...(typeof error?.message === 'string' ? { message: error.message } : {}),
    }
  } catch {
    return {}
  }
}

const codeOf = async (response: Response) => (await bodyOf(response)).code

/**
 * What an answer means for a run. 401, 403 and the 503s of a missing store or an instance that is not
 * ready end it, each with its own fixed sentence (`/api/v1` gives a 403 as `scope_required` or
 * `role_forbidden`, and both 503s the code `not_configured`, told apart by their message).
 */
async function verdict(response: Response): Promise<Verdict> {
  if (response.status === 401) return { stop: STOP_TOKEN }
  const { code, message } = await bodyOf(response)
  if (response.status === 403) return { stop: code === 'role_forbidden' ? STOP_ROLE : code === 'scope_required' ? STOP_SCOPE : STOP_FORBIDDEN }
  if (response.status === 503 && code === 'not_configured') {
    if (message?.includes('attachments are not configured')) return { stop: STOP_STORE }
    if (message?.includes('migrating') || message?.includes('no database')) return { stop: STOP_NOT_READY }
  }
  return { status: response.status, ...(code && KNOWN_CODES.has(code) ? { code } : {}) }
}

const reasonOf = (v: { status: number; code?: string }) => (v.code ? `${v.status} ${v.code}` : String(v.status))

/** How a run waits and what it says before it does. */
export interface Wait {
  sleep?: (ms: number) => Promise<void>
  /** Gets the one line printed before a wait for the instance's request limit. */
  note?: (line: string) => void
}

const realSleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
/** After a 429: the most waits for one request, the longest one wait (seconds), the wait when the answer names none. */
const MAX_WAITS = 5
const MAX_WAIT_SECONDS = 120
const DEFAULT_RETRY_SECONDS = 30
const NETWORK_PAUSE_MS = 2000

/** The seconds a 429 asks for: the body's `retryAfter`, else the `Retry-After` header, else 30. */
async function retrySeconds(response: Response): Promise<number> {
  try {
    const details = ((await response.clone().json()) as { error?: { details?: { retryAfter?: unknown } } })?.error?.details
    if (typeof details?.retryAfter === 'number' && Number.isFinite(details.retryAfter) && details.retryAfter >= 0) return details.retryAfter
  } catch {
    // No readable body: the header.
  }
  const header = Number(response.headers.get('retry-after'))
  return response.headers.get('retry-after') !== null && Number.isFinite(header) && header >= 0 ? header : DEFAULT_RETRY_SECONDS
}

/**
 * One request. A 429 is waited out (the seconds the instance names plus one, at most 120, at most
 * five times) and the same request is sent again; a failure of the network layer is repeated once
 * after two seconds, and only the second one is the word `network`, whatever its message said.
 * The body is the same value each time, so a file is read once and the same bytes go out again.
 *
 * `once` is for a request that must not go out twice: after a failure of the network layer (or the
 * timeout) the instance may have done the work, so the answer is `network` at once. A 429 has done
 * nothing, so it is still waited out.
 */
async function send(fetchFn: typeof fetch, wait: Wait, url: string, init: RequestInit, token: string, once = false): Promise<Response | 'network'> {
  const sleep = wait.sleep ?? realSleep
  let waits = 0
  let repeated = false
  for (;;) {
    let response: Response
    try {
      response = await fetchFn(url, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.headers as Record<string, string>) }, redirect: 'manual', signal: AbortSignal.timeout(REQUEST_MS) })
    } catch {
      if (repeated || once) return 'network'
      repeated = true
      await sleep(NETWORK_PAUSE_MS)
      continue
    }
    if (response.status !== 429 || waits >= MAX_WAITS) return response
    const seconds = Math.min(MAX_WAIT_SECONDS, Math.ceil(await retrySeconds(response)) + 1)
    waits += 1
    wait.note?.(`Warte ${seconds} Sekunden (Anfragegrenze der Instanz)`)
    await sleep(seconds * 1000)
  }
}

/** The files a card has: each id with the checksum the instance holds for it (none if it holds none). */
type Listed = { have: Map<string, string | undefined> } | { stop: string } | { failed: string }

/** The ids, and checksums, of the files a card already has. */
async function listed(base: string, itemId: string, target: Target, fetchFn: typeof fetch, wait: Wait): Promise<Listed> {
  const response = await send(fetchFn, wait, `${base}/api/v1/items/${encodeURIComponent(itemId)}/attachments`, { method: 'GET' }, target.token)
  if (response === 'network') return { failed: 'network' }
  if (response.status !== 200) {
    const v = await verdict(response)
    return 'stop' in v ? v : { failed: reasonOf(v) }
  }
  try {
    const body = (await response.json()) as { data?: unknown }
    if (!Array.isArray(body.data)) return { failed: 'bad_response' }
    const have = new Map<string, string | undefined>()
    for (const entry of body.data as { id?: unknown; sha256?: unknown }[]) {
      if (typeof entry?.id === 'string') have.set(entry.id, typeof entry.sha256 === 'string' ? entry.sha256.trim().toLowerCase() : undefined)
    }
    return { have }
  } catch {
    return { failed: 'bad_response' }
  }
}

type Sent = { outcome: 'uploaded' | 'alreadyThere' | 'noFile' } | { failed: string } | { stop: string }

/** Checks one file, reads it and sends it. Reads the one file only, so memory stays at one file. */
async function sendOne(job: UploadJob, base: string, target: Target, fetchFn: typeof fetch, wait: Wait): Promise<Sent> {
  if (!job.fileName.trim()) return { failed: 'name_empty' }
  if (job.fileName.length > MAX_NAME) return { failed: 'name_too_long' }

  let bytes: Buffer
  try {
    const info = await stat(job.path)
    if (!info.isFile()) return { failed: 'read_error' }
    if (info.size > MAX_BYTES) return { failed: 'too_large' }
    bytes = await readFile(job.path)
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? { outcome: 'noFile' } : { failed: 'read_error' }
  }
  if (bytes.byteLength > MAX_BYTES) return { failed: 'too_large' }
  const sha256 = sha256Of(bytes)
  if (job.sha256 !== undefined && job.sha256.trim().toLowerCase() !== sha256) return { failed: 'checksum' }

  const form = new FormData()
  form.append('file', new File([bytes as Uint8Array<ArrayBuffer>], job.fileName, job.contentType ? { type: job.contentType } : {}))
  form.append('id', job.id)
  if (job.createdAt !== undefined) form.append('createdAt', String(job.createdAt))
  form.append('sha256', sha256)
  const response = await send(fetchFn, wait, `${base}/api/v1/items/${encodeURIComponent(job.itemId)}/attachments`, { method: 'POST', body: form }, target.token)
  if (response === 'network') return { failed: 'network' }
  if (response.status === 201) return { outcome: 'uploaded' }
  if (response.status === 200) return { outcome: 'alreadyThere' }
  const v = await verdict(response)
  if ('stop' in v) return v
  // The id is held with another checksum: the same case as a listed one, found by a race.
  return { failed: v.status === 409 && v.code === 'checksum_conflict' ? 'changed' : reasonOf(v) }
}

const natural = new Intl.Collator('en', { numeric: true }).compare

/**
 * Sends the jobs to the instance and counts what became of each: exactly one outcome per job. Before
 * bytes go out for a card, the instance is asked which files the card has; those count as
 * `alreadyThere` without being sent. Nothing stops the run except an answer that every further
 * upload would get as well (no token, no right, no file storage): then `stopped` says why and how
 * many jobs were not tried.
 */
export async function uploadAttachments(jobs: UploadJob[], target: Target, fetchFn: typeof fetch = fetch, wait: Wait = {}): Promise<UploadResult> {
  const base = checkUrl(target.url)
  const result: UploadResult = {
    uploaded: 0,
    alreadyThere: 0,
    noFile: 0,
    noCard: 0,
    failed: [],
    ids: { uploaded: [], alreadyThere: [], noFile: [], noCard: [] },
    cards: { uploaded: [], alreadyThere: [], noFile: [], noCard: [], failed: [] },
  }
  const cards: Record<Outcome | 'failed', Set<string>> = { uploaded: new Set(), alreadyThere: new Set(), noFile: new Set(), noCard: new Set(), failed: new Set() }
  const done = (outcome: Outcome, job: UploadJob) => {
    result[outcome] += 1
    result.ids[outcome].push(job.id)
    cards[outcome].add(job.itemId)
  }
  const fail = (job: UploadJob, reason: string) => {
    result.failed.push({ id: job.id, reason })
    cards.failed.add(job.itemId)
  }

  // What needs no request is counted first, so an early stop still gives a complete picture of it.
  const byCard = new Map<string, UploadJob[]>()
  for (const job of jobs) {
    if (job.skip === 'duplicate') {
      fail(job, 'duplicate')
      continue
    }
    if (job.skip) {
      done(job.skip, job)
      continue
    }
    byCard.set(job.itemId, [...(byCard.get(job.itemId) ?? []), job])
  }

  let stop: string | undefined
  let notTried = 0
  for (const [itemId, group] of byCard) {
    if (stop) {
      notTried += group.length
      continue
    }
    const have = await listed(base, itemId, target, fetchFn, wait)
    if ('stop' in have) {
      stop = have.stop
      notTried += group.length
      continue
    }
    if ('failed' in have) {
      for (const job of group) fail(job, have.failed)
      continue
    }
    for (const job of group) {
      if (stop) {
        notTried += 1
        continue
      }
      if (have.have.has(job.id)) {
        // The id is there. The same file is `alreadyThere`; another one under that id is a change the
        // instance would refuse (409), which an operator has to settle: nothing is sent.
        const held = have.have.get(job.id)
        if (held !== undefined && job.sha256 !== undefined && job.sha256.trim().toLowerCase() !== held) fail(job, 'changed')
        else done('alreadyThere', job)
        continue
      }
      const sent = await sendOne(job, base, target, fetchFn, wait)
      if ('stop' in sent) {
        // This job was tried and not sent; the rest of the group is counted by the turns that follow.
        stop = sent.stop
        notTried += 1
      } else if ('failed' in sent) fail(job, sent.failed)
      else done(sent.outcome, job)
    }
  }

  for (const list of Object.values(result.ids)) list.sort(natural)
  result.failed.sort((a, b) => natural(a.id, b.id))
  for (const name of Object.keys(cards) as (Outcome | 'failed')[]) result.cards[name] = [...cards[name]].sort(natural)
  if (stop) result.stopped = { reason: stop, notTried }
  return result
}

/* ---- einspielen ---------------------------------------------------------------------------- */

const SCOPE_HINT = 'workspace:admin'

/**
 * Posts the workspace file to `POST /api/v1/workspace`. The answer is the counts the server reports,
 * or a message in words (never the server's own text or the token).
 */
export async function importWorkspace(
  text: string,
  target: Target,
  fetchFn: typeof fetch = fetch,
  wait: Wait = {},
): Promise<{ ok: true; boards: number; items: number } | { ok: false; message: string }> {
  const base = checkUrl(target.url)
  // Not repeated after a network error: the import is not idempotent, and a second try after one that
  // arrived would be answered 409, "the instance has boards", which would read as "nothing happened".
  const response = await send(fetchFn, wait, `${base}/api/v1/workspace`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: text }, target.token, true)
  if (response === 'network') {
    return {
      ok: false,
      message:
        'Die Verbindung zur Instanz ist abgebrochen (Netzwerkfehler oder Zeitüberschreitung). Ob der Import angekommen ist, ist unklar: ' +
        'erst in der Instanz prüfen, ob die Boards da sind, und nur wenn nicht, einspielen noch einmal aufrufen.',
    }
  }
  if (response.status === 200) {
    try {
      const imported = ((await response.json()) as { imported?: { boards?: unknown; items?: unknown } }).imported
      if (typeof imported?.boards === 'number' && typeof imported.items === 'number') return { ok: true, boards: imported.boards, items: imported.items }
    } catch {
      // Answered 200 without counts: the file's own counts below.
    }
    try {
      const file = JSON.parse(text) as { boards?: unknown[]; items?: unknown[] }
      return { ok: true, boards: file.boards?.length ?? 0, items: file.items?.length ?? 0 }
    } catch {
      return { ok: false, message: 'Die Instanz hat 200 geantwortet, aber ohne Zahlen.' }
    }
  }
  const code = await codeOf(response)
  switch (response.status) {
    case 401:
      return { ok: false, message: 'Die Instanz hat das Token abgelehnt (401). KT_TOKEN prüfen.' }
    case 403:
      return {
        ok: false,
        message:
          code === 'role_forbidden'
            ? 'Der Besitzer des Tokens darf das in dieser Instanz nicht (403, role_forbidden). Nur ein Administrator darf einspielen.'
            : `Das Token darf das nicht (403). Es braucht das Recht ${SCOPE_HINT}.`,
      }
    case 409:
      return { ok: false, message: 'Die Instanz hat schon Boards; sie wurde nicht verändert. einspielen gilt nur für eine leere Instanz.' }
    case 413:
      return { ok: false, message: 'Die Datei ist größer, als die Instanz an dieser Stelle annimmt (413); sie wurde nicht verändert.' }
    case 422:
      return { ok: false, message: 'Die Instanz kann die Datei nicht lesen (422); sie wurde nicht verändert.' }
    default:
      return { ok: false, message: `Die Instanz hat die Datei nicht angenommen (${response.status}${code && KNOWN_CODES.has(code) ? ` ${code}` : ''}).` }
  }
}

/* ---- The commands -------------------------------------------------------------------------- */

/** The message of an error with the token taken out, in case a layer below quoted it. */
function plain(error: unknown, token: string | undefined): string {
  // `describeError` cuts a JSON parse error down to the file: the text V8 quotes may be the export's own.
  let message = describeError(error)
  if (token) message = message.split(token).join('***')
  return message
}

function tokenOf(env: Record<string, string | undefined>): string | undefined {
  const token = env.KT_TOKEN?.trim()
  return token ? token : undefined
}

const NO_TOKEN = 'KT_TOKEN fehlt: das Token steht nur in dieser Umgebungsvariablen, nie in einem Argument.'

/** `einspielen --datei <workspace.json> --url <Instanz>`: returns the exit code. */
export async function runEinspielen(args: { datei: string; url: string }, env: Record<string, string | undefined>, deps: Deps = {}): Promise<number> {
  const out = deps.out ?? console.log
  const err = deps.err ?? console.error
  const token = tokenOf(env)
  try {
    checkUrl(args.url)
    if (!token) {
      err(`Fehler: ${NO_TOKEN}`)
      return 1
    }
    const text = readFileSync(resolve(args.datei), 'utf8')
    const answer = await importWorkspace(text, { url: args.url, token }, deps.fetchFn, { sleep: deps.sleep, note: out })
    if (!answer.ok) {
      err(`Fehler: ${answer.message}`)
      return 1
    }
    out(`Boards: ${answer.boards}`)
    out(`Karten: ${answer.items}`)
    return 0
  } catch (error) {
    err(`Fehler: ${error instanceof TargetError ? plain(error, token) : error instanceof Error && 'code' in error && error.code === 'ENOENT' ? `Datei nicht gefunden: ${args.datei}` : plain(error, token)}`)
    return 1
  }
}

/** The card ids `konvertieren` put into `workspace.json`. */
function convertedCards(workspaceFile: string): Set<number> {
  if (!existsSync(workspaceFile)) throw new Error(`${workspaceFile} fehlt: erst konvertieren, dann einspielen`)
  let file: { items?: { id?: unknown }[] }
  try {
    file = JSON.parse(readFileSync(workspaceFile, 'utf8'))
  } catch {
    // No cause: the parser quotes the text around the fault, and that text is the export's.
    throw new Error(`Cannot parse ${workspaceFile}: not valid JSON; convert again`)
  }
  const items = Array.isArray(file?.items) ? file.items : []
  const ids = new Set<number>()
  for (const item of items) {
    const match = typeof item.id === 'string' ? /^kz-card-(\d+)$/.exec(item.id) : null
    if (match) ids.add(Number(match[1]))
  }
  return ids
}

/** Writes the file under a temporary name beside it and moves it into place. */
function writeAtomically(path: string, text: string): void {
  const temporary = `${path}.neu-${process.pid}`
  try {
    writeFileSync(temporary, text)
    renameSync(temporary, path)
  } finally {
    rmSync(temporary, { force: true })
  }
}

/** The report file: counts and ids, no time, so the same state gives the same bytes. */
function berichtOf(result: UploadResult): string {
  const { uploaded, alreadyThere, noFile, noCard, failed, ids, cards, stopped } = result
  return `${JSON.stringify({ uploaded, alreadyThere, noFile, noCard, failed, ids, cards, ...(stopped ? { stopped } : {}) }, null, 2)}\n`
}

/** `anhaenge --export <Ordner> --out <Ordner> --url <Instanz> [--boards …]`: returns the exit code. */
export async function runAnhaenge(
  args: { exportDir: string; outDir: string; url: string; boards?: number[] },
  env: Record<string, string | undefined>,
  deps: Deps = {},
): Promise<number> {
  const out = deps.out ?? console.log
  const err = deps.err ?? console.error
  const token = tokenOf(env)
  try {
    checkUrl(args.url)
    if (!token) {
      err(`Fehler: ${NO_TOKEN}`)
      return 1
    }
    const outDir = resolve(args.outDir)
    const exportDir = resolve(args.exportDir)
    const cardIds = convertedCards(join(outDir, 'workspace.json'))
    const exp = readExport(exportDir)
    if (args.boards) {
      const boards = new Set(args.boards)
      for (const card of exp.cards) if (!boards.has(card.boardId)) cardIds.delete(card.id)
    }

    const jobs = planUploads(exp, cardIds, join(outDir, 'ueberlang'), join(exportDir, 'anhaenge'))
    const result = await uploadAttachments(jobs, { url: args.url, token }, deps.fetchFn, { sleep: deps.sleep, note: out })
    mkdirSync(outDir, { recursive: true })
    writeAtomically(join(outDir, 'anhaenge-bericht.json'), berichtOf(result))

    out(`Aufträge: ${jobs.length}`)
    out(`hochgeladen: ${result.uploaded}`)
    out(`schon vorhanden: ${result.alreadyThere}`)
    out(`ohne Datei: ${result.noFile}`)
    out(`ohne Karte: ${result.noCard}`)
    out(`fehlgeschlagen: ${result.failed.length}`)
    for (const { id, reason } of result.failed.slice(0, 20)) out(`  ${id}: ${reason}`)
    if (result.failed.length > 20) out(`  … und ${result.failed.length - 20} weitere, siehe anhaenge-bericht.json`)
    if (result.stopped) err(`Abgebrochen: ${result.stopped.reason} (${result.stopped.notTried} Aufträge nicht versucht)`)
    out(`anhaenge-bericht.json: ${join(outDir, 'anhaenge-bericht.json')}`)
    return result.stopped || result.failed.length > 0 ? 1 : 0
  } catch (error) {
    err(`Fehler: ${plain(error, token)}`)
    return 1
  }
}

