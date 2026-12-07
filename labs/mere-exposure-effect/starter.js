/**
 * Pick the option that does best on your list.
 *
 * - Each option is `{ id, timesSeen, score }`.
 * - Return the `id` with the highest `score`. Ignore `timesSeen`.
 * - On a tie, the option that comes first wins.
 * - Throw a `RangeError` whose message contains "empty" when the list is empty.
 *
 * @param {{ id: string, timesSeen: number, score: number }[]} options
 * @returns {string}
 */
export function pickByScore(options) {
  throw new Error('Not implemented');
}

/**
 * Pick the option you have met most often.
 *
 * - Return the `id` with the highest `timesSeen`.
 * - Same tie rule and same error as `pickByScore`.
 *
 * @param {{ id: string, timesSeen: number, score: number }[]} options
 * @returns {string}
 */
export function familiarityPick(options) {
  throw new Error('Not implemented');
}
