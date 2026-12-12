/**
 * Prefix row: cell i holds a[0] + ... + a[i].
 *
 * @param {number[]} a
 */
export function buildPrefix(a) {
  const prefix = [];
  let running = 0;
  for (const x of a) {
    running += x;
    prefix.push(running);
  }
  return prefix;
}

/**
 * The sum of a[i..j] from the prefix row, with one subtraction.
 *
 * @param {number[]} prefix
 * @param {number} i
 * @param {number} j
 */
export function rangeSum(prefix, i, j) {
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || i > j || j >= prefix.length) {
    throw new RangeError(`need 0 <= i <= j < ${prefix.length}, got i = ${i}, j = ${j}`);
  }
  return i === 0 ? prefix[j] : prefix[j] - prefix[i - 1];
}
