/**
 * How each value feels next to the one before it.
 *
 * - Return one entry for each value after the first: `value - previous value`.
 * - Return `[]` for a list of 0 or 1 values.
 *
 * @param {number[]} values
 * @returns {number[]}
 */
export function feltChanges(values) {
  throw new Error('Not implemented');
}

/**
 * How each value compares with a fixed yardstick.
 *
 * - Return one entry for each value: `value - yardstick`.
 * - Throw a `TypeError` whose message contains "yardstick" when `yardstick` is not a finite number.
 *
 * @param {number[]} values
 * @param {number} yardstick
 * @returns {number[]}
 */
export function againstYardstick(values, yardstick) {
  throw new Error('Not implemented');
}
