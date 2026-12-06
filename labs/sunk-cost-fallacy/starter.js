/**
 * Pick the option with the best future net value.
 *
 * - Each option is `{ id, spent, futureCost, futureValue }`.
 * - Future net value is `futureValue - futureCost`. Ignore `spent`: it is gone under every option.
 * - On a tie, the option that comes first in the list wins.
 * - Throw a `RangeError` whose message contains "empty" when `options` is empty.
 *
 * @param {{ id: string, spent: number, futureCost: number, futureValue: number }[]} options
 * @returns {string} the id of the best option
 */
export function decide(options) {
  throw new Error('Not implemented');
}

/**
 * Check pre-set kill criteria against current values.
 *
 * - Each criterion is `{ metric, max }` or `{ metric, min }`.
 * - A criterion is breached when the value is above `max` or below `min`. Equal to the limit is not a breach.
 * - Throw an `Error` that names the metric when `actuals` has no value for it.
 *
 * @param {({ metric: string, max: number } | { metric: string, min: number })[]} criteria
 * @param {Record<string, number>} actuals current value per metric name
 * @returns {{ stop: boolean, breached: string[] }} breached metric names in criteria order
 */
export function killCheck(criteria, actuals) {
  throw new Error('Not implemented');
}
