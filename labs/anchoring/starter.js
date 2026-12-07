/**
 * Return the median of a list of numbers.
 *
 * - Sort a copy. Do not change the input list.
 * - For an even count, return the mean of the two middle values.
 * - Throw a `RangeError` whose message contains "empty" when the list is empty.
 *
 * @param {number[]} values
 * @returns {number}
 */
export function median(values) {
  throw new Error('Not implemented');
}

/**
 * Measure how far an anchor moved a group's guesses.
 *
 * - `lowGroup` holds the guesses of people who saw the low anchor.
 * - `highGroup` holds the guesses of people who saw the high anchor.
 * - Return `median(highGroup) - median(lowGroup)`.
 * - A result of 0 means the anchor moved nothing.
 *
 * @param {number[]} lowGroup
 * @param {number[]} highGroup
 * @returns {number}
 */
export function anchorGap(lowGroup, highGroup) {
  throw new Error('Not implemented');
}
