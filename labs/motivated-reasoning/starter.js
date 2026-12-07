/**
 * The mean number of checks for one kind of news.
 *
 * - Each entry is `{ news, checks }`, where `news` is 'good' or 'bad'.
 * - Throw a `RangeError` whose message contains "no entries" when no entry has that `news`.
 *
 * @param {{ news: 'good' | 'bad', checks: number }[]} log
 * @param {'good' | 'bad'} news
 * @returns {number}
 */
export function averageChecks(log, news) {
  throw new Error('Not implemented');
}

/**
 * Is there a double standard?
 *
 * - Return `true` when the mean checks for bad news and good news differ by more than `tolerance`.
 *
 * @param {{ news: 'good' | 'bad', checks: number }[]} log
 * @param {number} tolerance
 * @returns {boolean}
 */
export function doubleStandard(log, tolerance) {
  throw new Error('Not implemented');
}
