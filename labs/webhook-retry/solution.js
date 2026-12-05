/**
 * Deliver one webhook event with retries and exponential backoff.
 *
 * @param {{ id: string }} event
 * @param {{
 *   send: (event: { id: string }, attempt: number) => Promise<number>,
 *   sleep: (ms: number) => Promise<void>,
 *   maxAttempts?: number,
 *   baseDelayMs?: number,
 * }} options
 * @returns {Promise<{ delivered: boolean, attempts: number, status: number }>}
 */
export async function deliver(event, { send, sleep, maxAttempts = 5, baseDelayMs = 2000 }) {
  let delay = baseDelayMs;
  for (let attempt = 1; ; attempt++) {
    const status = await send(event, attempt);
    if (status >= 200 && status < 300) return { delivered: true, attempts: attempt, status };

    // 501 and 505 mean the server does not support the request, so a retry cannot help.
    const retryable = status >= 500 && status < 600 && status !== 501 && status !== 505;
    if (!retryable || attempt >= maxAttempts) return { delivered: false, attempts: attempt, status };

    await sleep(delay);
    delay *= 2;
  }
}
