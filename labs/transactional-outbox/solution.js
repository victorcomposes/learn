/**
 * Message relay, one pass: publish every unsent outbox row, then record it as sent.
 *
 * @param {{ unsent(): Promise<Array<{ id: string, type: string, payload: any }>>, markSent(id: string): Promise<void> }} outbox
 * @param {(row: { id: string, type: string, payload: any }) => Promise<void>} publish
 * @returns {Promise<number>} the number of rows published and marked sent
 */
export async function relayOnce(outbox, publish) {
  const rows = await outbox.unsent();
  let count = 0;
  for (const row of rows) {
    // Publish first, mark second. A crash between the two repeats the message
    // on the next pass, which the idempotent consumer absorbs. The reverse
    // order would lose the message.
    await publish(row);
    await outbox.markSent(row.id);
    count++;
  }
  return count;
}

/**
 * Idempotent consumer: apply a message only the first time its id arrives.
 *
 * @param {{ id: string, type: string, payload: any }} message
 * @param {{ has(id: string): boolean | Promise<boolean>, add(id: string): any }} processedIds
 * @param {(message: { id: string, type: string, payload: any }) => Promise<void>} apply
 * @returns {Promise<boolean>} true if applied, false if skipped as a repeat
 */
export async function handleOnce(message, processedIds, apply) {
  if (await processedIds.has(message.id)) return false;
  await apply(message);
  await processedIds.add(message.id);
  return true;
}
