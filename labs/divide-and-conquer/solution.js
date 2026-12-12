function check(n) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('n must be a whole number of 1 or more');
}

/**
 * The largest number in a non-empty array, by splitting it in halves.
 *
 * @param {number[]} items
 * @returns {number}
 */
export function maxValue(items) {
  if (items.length === 0) throw new RangeError('items is empty');
  if (items.length === 1) return items[0];
  const mid = Math.floor(items.length / 2);
  const left = maxValue(items.slice(0, mid));
  const right = maxValue(items.slice(mid));
  return left > right ? left : right;
}

/**
 * The number of levels of the split tree for a problem of size n.
 *
 * @param {number} n
 * @returns {number}
 */
export function levels(n) {
  check(n);
  return n === 1 ? 1 : 1 + levels(Math.ceil(n / 2));
}

/**
 * The sum of the piece sizes at each depth of the split tree.
 *
 * @param {number} n
 * @returns {number[]}
 */
export function workPerLevel(n) {
  check(n);
  const sums = [];
  const split = (size, depth) => {
    sums[depth] = (sums[depth] ?? 0) + size;
    if (size > 1) {
      split(Math.ceil(size / 2), depth + 1);
      split(Math.floor(size / 2), depth + 1);
    }
  };
  split(n, 0);
  return sums;
}
