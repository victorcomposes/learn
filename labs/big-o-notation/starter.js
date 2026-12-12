/**
 * Count the items a scan looks at, from the start, until the first item equal to `target`.
 *
 * - Stop at the first match.
 * - A missing target costs `items.length` steps.
 *
 * @param {unknown[]} items the items to scan
 * @param {unknown} target the value to find
 * @returns {number} the number of items looked at
 */
export function linearSteps(items, target) {
  throw new Error('Not implemented');
}

/**
 * Count the middle looks of a binary search in a sorted array.
 *
 * - Look at index `Math.floor((lo + hi) / 2)`, then keep one half.
 * - Stop at once when the middle item equals `target`.
 * - An empty array costs 0 steps.
 *
 * @param {number[]} sorted numbers in ascending order
 * @param {number} target the value to find
 * @returns {number} the number of middle looks
 */
export function binarySteps(sorted, target) {
  throw new Error('Not implemented');
}

/**
 * Count the comparisons when every item meets every item, itself included.
 *
 * @param {unknown[]} items the items to compare
 * @returns {number} the number of comparisons
 */
export function pairSteps(items) {
  throw new Error('Not implemented');
}
