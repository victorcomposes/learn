/**
 * Find the window of `k` neighbouring values with the largest total, in one pass.
 *
 * - Return `{ start, sum }`: the index where the best window starts, and its total.
 * - On a tie, keep the window that starts first.
 * - Throw a `RangeError` unless k is a whole number from 1 to `a.length`.
 * - Sum the first k values once. Then for each step to the right, subtract the value that leaves
 *   and add the value that enters.
 *
 * @param {number[]} a
 * @param {number} k the width of the window
 * @returns {{ start: number, sum: number }}
 */
export function bestWindow(a, k) {
  throw new Error('Not implemented');
}
