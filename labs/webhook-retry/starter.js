/**
 * Deliver one webhook event with retries and exponential backoff.
 *
 * - `send(event, attempt)` posts the event and resolves to an HTTP status code.
 *   `attempt` starts at 1.
 * - A 2xx status means delivered: stop at once.
 * - A 5xx status other than 501 or 505 may be temporary: wait, then send the
 *   same event again. Wait `baseDelayMs` before the first retry and double the
 *   wait before each later retry (2000, 4000, 8000, ...). Call `sleep(ms)` to wait.
 * - Any other status is final, 501 and 505 included: stop without a retry.
 * - Make at most `maxAttempts` attempts in total. Do not sleep after the last one.
 *
 * @param {{ id: string }} event
 * @param {{
 *   send: (event: { id: string }, attempt: number) => Promise<number>,
 *   sleep: (ms: number) => Promise<void>,
 *   maxAttempts?: number,
 *   baseDelayMs?: number,
 * }} options
 * @returns {Promise<{ delivered: boolean, attempts: number, status: number }>}
 *   `status` is the status of the last attempt.
 */
export async function deliver(event, { send, sleep, maxAttempts = 5, baseDelayMs = 2000 }) {
  throw new Error('Not implemented');
}
