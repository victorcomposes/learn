/**
 * Running totals: cell i holds a[0] + ... + a[i].
 *
 * @param {number[]} a
 */
export function buildTotals(a) {
  const totals = [];
  let running = 0;
  for (const x of a) {
    running += x;
    totals.push(running);
  }
  return totals;
}

/**
 * The sum of a[i..j] from the running totals, with one subtraction.
 *
 * @param {number[]} totals
 * @param {number} i
 * @param {number} j
 */
export function rangeSum(totals, i, j) {
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || i > j || j >= totals.length) {
    throw new RangeError(`need 0 <= i <= j < ${totals.length}, got i = ${i}, j = ${j}`);
  }
  return i === 0 ? totals[j] : totals[j] - totals[i - 1];
}
