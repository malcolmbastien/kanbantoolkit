/**
 * The one repository instance.
 *
 * `chooseRepository()` wires storage to a tab channel; creating it twice creates two channels
 * writing the same key. Persistence and the write queue share this one.
 */

import { chooseRepository } from '@/lib/repository'

export const repository = chooseRepository()
