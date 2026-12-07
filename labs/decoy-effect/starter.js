/**
 * Is option `a` dominated by option `b`?
 *
 * - Each option is `{ id, price, size }`. A lower price is better. A bigger size is better.
 * - Return `true` when `b` is at least as good as `a` on both, and strictly better on at least one.
 *
 * @param {{ id: string, price: number, size: number }} a
 * @param {{ id: string, price: number, size: number }} b
 * @returns {boolean}
 */
export function isDominated(a, b) {
  throw new Error('Not implemented');
}

/**
 * Remove every decoy from a list of options.
 *
 * - Return the ids of the options that no other option dominates, in list order.
 * - Do not change the input list.
 * - Throw a `RangeError` whose message contains "empty" when the list is empty.
 *
 * @param {{ id: string, price: number, size: number }[]} options
 * @returns {string[]}
 */
export function coverDecoys(options) {
  throw new Error('Not implemented');
}
