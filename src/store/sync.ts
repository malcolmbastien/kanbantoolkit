/**
 * One write at a time, in the order the changes were made.
 *
 * Typing is many changes, and each is based on the revision the one before it produced. Firing them
 * at once would let the second overtake the first and be refused by the server — a conflict with
 * ourselves, which no person could act on. The chain is the smallest thing that cannot happen to.
 *
 * A write that cannot reach the server is held with the key it was made under, so a retry is the
 * same change rather than a new one. The queue is what lets a tab go offline and come back without
 * losing the words typed while it was away.
 */

import { mergeLog } from '@/lib/history'
import { queue, newKey, type QueuedWrite } from '@/lib/queue'
import type { CommitAnswer } from '@/lib/repository'
import { isFrozen, useSync } from '@/lib/sync'
import type { Item } from '@/domain/types'
import { repository } from './backend'
import { storeApi } from './bind'

let sending: Promise<void> = Promise.resolve()

export function enqueue(sent: Array<{ item: Item; baseRev: number; parentId?: string | null }>): void {
  // A card's write is in flight until the server answers it. The design sync waits on this count,
  // because a placement sent before its card is known is skipped by the server — and a skipped
  // placement is how an item ends up belonging to no board.
  useSync.setState((state) => ({ pending: state.pending + sent.length }))
  sending = sending
    .then(() => sendChanges(sent))
    .catch(() => {
      // `sendChanges` reports per item; a throw here is the chain's own, and it must not stop the next.
    })
    .finally(() => {
      useSync.setState((state) => ({ pending: Math.max(0, state.pending - sent.length) }))
    })
}

/**
 * Send accepted changes, and keep whichever version comes back.
 *
 * A refusal is not an error to swallow: the server's newer card is adopted (its version is the
 * truth) and the refusal is published, so the app can say that this edit did not land rather than
 * pretend it did.
 */
async function sendChanges(sent: Array<{ item: Item; baseRev: number; parentId?: string | null }>): Promise<void> {
  for (const { item, baseRev, parentId } of sent) {
    if (isFrozen(item.id)) continue

    const key = newKey()

    if (useSync.getState().unreachable) {
      hold({ key, item, baseRev, at: Date.now(), ...(parentId !== undefined ? { parentId } : {}) })
      continue
    }

    const answer = await repository.commitItem(item, baseRev, key, parentId)

    if (answer.kind === 'unreachable') {
      hold({ key, item, baseRev, at: Date.now(), ...(parentId !== undefined ? { parentId } : {}) })
      continue
    }

    settle(answer, item, item.rev ?? 0)
  }
}

/** Put an accepted change where a connection can find it later. */
function hold(entry: QueuedWrite): void {
  if (!queue.add(entry)) useSync.getState().full()
  useSync.getState().setWaiting(queue.size())
  scheduleRetry()
}

/** Take the server's answer: it is the version that is kept, or the refusal that is named. */
type Settled = Exclude<CommitAnswer, { kind: 'unreachable' }>

function settle(answer: Settled, item: Item, sentRev: number): void {
  if (answer.kind === 'refused') {
    // The words stay where they were typed. The server's version is *offered* by the drawer, not
    // written over what the person was in the middle of saying — losing that is the worst outcome,
    // and a refusal replayed is the lost update the revision exists to prevent.
    useSync.getState().refuse({
      id: item.id,
      title: item.title,
      at: Date.now(),
      reason: answer.reason,
      ...(answer.holderName ? { holderName: answer.holderName } : {}),
      ...(answer.item ? { server: answer.item } : {}),
    })
    return
  }

  useSync.getState().resolve(item.id)

  // The server's version wins unless this tab has already moved past what was sent — the one case
  // where keeping the local one is not a second truth but a newer one.
  const server = answer.item
  if (server && (server.rev ?? 0) !== sentRev) {
    storeApi().setState((state) => ({
      items: state.items.map((local) =>
        local.id === server.id && (local.rev ?? 0) === sentRev
          ? // The answer carries the card, not its history. What this browser already read stays,
            // and the server's entries win where both have one.
            { ...server, ...(local.log?.length ? { log: mergeLog(local.log, server.log) } : {}) }
          : local,
      ),
    }))
  }
}

let flushing = false
/** How long to wait before trying a held queue again. `online` fires at once when it can. */
const RETRY_MS = 5_000
let retry: ReturnType<typeof setTimeout> | undefined

function scheduleRetry(): void {
  if (retry !== undefined) return
  retry = setTimeout(() => {
    retry = undefined
    void flushQueue()
  }, RETRY_MS)
}

/**
 * Send what was held, in the order it was made, once.
 *
 * Flushing stops at the first answer that does not arrive, so the order is never rearranged around
 * a gap. An entry is removed only when the server has answered it — applied or refused — because a
 * refusal is an answer and must not be retried.
 */
export async function flushQueue(): Promise<void> {
  if (flushing) return
  flushing = true
  try {
    for (const entry of queue.all()) {
      const answer = await repository.commitItem(entry.item, entry.baseRev, entry.key, entry.parentId)
      if (answer.kind === 'unreachable') {
        useSync.getState().unreachableNow()
        scheduleRetry()
        break
      }

      useSync.getState().reachable()
      queue.remove(entry.key)
      settle(answer, entry.item, entry.item.rev ?? 0)
    }
  } finally {
    flushing = false
    const left = queue.size()
    useSync.getState().setWaiting(left)
    if (left === 0 && retry !== undefined) {
      clearTimeout(retry)
      retry = undefined
    }
  }
}
