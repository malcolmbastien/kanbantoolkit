/**
 * The running store, for helpers that live outside `store.ts`.
 *
 * A helper needs to read or write the store, and the store needs the helper. A direct import in
 * both directions is a runtime cycle; this one-way handle is bound immediately after `create` and
 * is only read when an action runs, long after the module graph is settled.
 */

import type { Store } from '../store'

interface StoreApi {
  getState(): Store
  setState(partial: Partial<Store> | ((state: Store) => Partial<Store>)): void
}

let api: StoreApi | undefined

export function bindStore(next: StoreApi): void {
  api = next
}

export function storeApi(): StoreApi {
  if (!api) throw new Error('the store was used before it was bound')
  return api
}
