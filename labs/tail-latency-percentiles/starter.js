/**
 * Percentile by the nearest-rank method.
 *
 * - Sort the values from smallest to largest. Do not change the caller's array.
 * - Return the value at rank `ceil(p * n / 100)`, where `n` is the sample size
 *   and ranks count from 1.
 * - Throw a `RangeError` if `samples` is empty or `p` is not in the range 0 < p <= 100.
 *
 * @param {number[]} samples a non-empty array of numbers, in any order
 * @param {number} p the percentile, with 0 < p <= 100
 * @returns {number} the value at that rank
 */
export function percentile(samples, p) {
  throw new Error('Not implemented');
}

/**
 * The chance that at least one of n independent parallel calls is slow.
 *
 * - Each call is slow with probability `q`, independently of the others.
 * - Return the probability that one or more of the `n` calls is slow.
 *
 * @param {number} q the chance that one call is slow, from 0 to 1
 * @param {number} n the number of parallel calls
 * @returns {number} the chance that at least one call is slow
 */
export function fanOutSlowChance(q, n) {
  throw new Error('Not implemented');
}
