/**
 * Slide a window of width k across a and keep the largest total.
 *
 * @param {number[]} a
 * @param {number} k
 */
export function bestWindow(a, k) {
  if (!Number.isInteger(k) || k < 1 || k > a.length) throw new RangeError(`k must be a whole number from 1 to ${a.length}, got ${k}`);
  let sum = 0;
  for (let i = 0; i < k; i++) sum += a[i];
  let best = { start: 0, sum };
  for (let i = k; i < a.length; i++) {
    sum = sum - a[i - k] + a[i];
    if (sum > best.sum) best = { start: i - k + 1, sum };
  }
  return best;
}
