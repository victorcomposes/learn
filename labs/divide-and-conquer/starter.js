/**
 * The largest number in a non-empty array, found by divide and conquer.
 *
 * - Base case: an array of one item returns that item.
 * - Divide: cut the array at `Math.floor(items.length / 2)`.
 * - Conquer: find the maximum of each half by recursion.
 * - Combine: return the larger of the two.
 * - Throw a `RangeError` for an empty array. Do not change the caller's array.
 *
 * @param {number[]} items a non-empty array of numbers
 * @returns {number} the largest number
 */
export function maxValue(items) {
  throw new Error('Not implemented');
}

/**
 * The number of levels of the split tree for a problem of size n.
 *
 * - A piece of size `m` splits into pieces of size `ceil(m / 2)` and `floor(m / 2)`.
 * - A piece of size 1 does not split.
 * - Throw a `RangeError` unless `n` is a whole number of 1 or more.
 *
 * @param {number} n the size of the whole problem
 * @returns {number} the number of levels, with the whole problem as level 1
 */
export function levels(n) {
  throw new Error('Not implemented');
}

/**
 * The sum of the piece sizes at each depth of the split tree.
 *
 * - Item `d` of the result is the sum of the sizes of all pieces at depth `d`.
 * - The whole problem is depth 0.
 * - Throw a `RangeError` unless `n` is a whole number of 1 or more.
 *
 * @param {number} n the size of the whole problem
 * @returns {number[]} the work at each depth
 */
export function workPerLevel(n) {
  throw new Error('Not implemented');
}
