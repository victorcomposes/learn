/**
 * Message relay, one pass: publish every unsent outbox row, then record it as sent.
 *
 * - `outbox.unsent()` resolves to the unsent rows, oldest first: `{ id, type, payload }`.
 * - For each row in that order: `await publish(row)`, then `await outbox.markSent(row.id)`.
 * - If `publish` or `markSent` throws, stop and let the error propagate.
 *   Later rows stay unsent, so the next pass keeps the order.
 *
 * @param {{ unsent(): Promise<Array<{ id: string, type: string, payload: any }>>, markSent(id: string): Promise<void> }} outbox
 * @param {(row: { id: string, type: string, payload: any }) => Promise<void>} publish
 * @returns {Promise<number>} the number of rows published and marked sent
 */
export async function relayOnce(outbox, publish) {
  throw new Error('Not implemented');
}

/**
 * Idempotent consumer: apply a message only the first time its id arrives.
 *
 * - `processedIds` holds the ids of messages already applied (`has`, `add`).
 * - A repeated id is skipped: return false and do not call `apply`.
 * - A new id: `await apply(message)`, then record the id, then return true.
 *   If `apply` throws, do not record the id, so a redelivery can apply it.
 *
 * @param {{ id: string, type: string, payload: any }} message
 * @param {{ has(id: string): boolean | Promise<boolean>, add(id: string): any }} processedIds
 * @param {(message: { id: string, type: string, payload: any }) => Promise<void>} apply
 * @returns {Promise<boolean>} true if applied, false if skipped as a repeat
 */
export async function handleOnce(message, processedIds, apply) {
  throw new Error('Not implemented');
}
