/**
 * Build the running totals of `a`.
 *
 * - Return a new array of the same length. Cell i holds a[0] + ... + a[i].
 * - Do not change `a`.
 *
 * @param {number[]} a
 * @returns {number[]}
 */
export function buildTotals(a) {
  throw new Error('Not implemented');
}

/**
 * Sum the original values from index i to index j, both included, using the running totals.
 *
 * - Throw a `RangeError` unless i and j are whole numbers with 0 <= i <= j < totals.length.
 *
 * @param {number[]} totals the result of buildTotals
 * @param {number} i the first index of the range
 * @param {number} j the last index of the range
 * @returns {number}
 */
export function rangeSum(totals, i, j) {
  throw new Error('Not implemented');
}
