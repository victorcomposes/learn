/**
 * Count every case, not only the ones that fit.
 *
 * - `fits(case)` returns `true` when the case fits the belief.
 * - Return `{ fit, against }`: how many cases fit and how many do not.
 *
 * @param {unknown[]} cases
 * @param {(c: unknown) => boolean} fits
 * @returns {{ fit: number, against: number }}
 */
export function tally(cases, fits) {
  throw new Error('Not implemented');
}

/**
 * Find the tests that can tell a guess from the real rule.
 *
 * - `guess(test)` and `rule(test)` return `true` or `false`.
 * - Return the tests where the two give different answers, in list order.
 *
 * @param {unknown[]} tests
 * @param {(t: unknown) => boolean} guess
 * @param {(t: unknown) => boolean} rule
 * @returns {unknown[]}
 */
export function revealing(tests, guess, rule) {
  throw new Error('Not implemented');
}
