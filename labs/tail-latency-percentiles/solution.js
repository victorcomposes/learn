/**
 * Percentile by the nearest-rank method.
 *
 * @param {number[]} samples a non-empty array of numbers, in any order
 * @param {number} p the percentile, with 0 < p <= 100
 * @returns {number} the value at rank ceil(p * n / 100) of the sorted sample, ranks counted from 1
 */
export function percentile(samples, p) {
  if (!Array.isArray(samples) || samples.length === 0) throw new RangeError('samples must be a non-empty array');
  if (!(p > 0 && p <= 100)) throw new RangeError(`p must be above 0 and at most 100, got ${p}`);
  const sorted = [...samples].sort((a, b) => a - b);
  // p * n / 100, not p / 100 * n: 7 / 100 * 100 is 7.000000000000001, which would round up to rank 8
  const rank = Math.ceil((p * sorted.length) / 100);
  return sorted[rank - 1];
}

/**
 * The chance that at least one of n independent parallel calls is slow.
 *
 * @param {number} q the chance that one call is slow, from 0 to 1
 * @param {number} n the number of parallel calls
 * @returns {number} the chance that at least one call is slow
 */
export function fanOutSlowChance(q, n) {
  return 1 - (1 - q) ** n;
}
