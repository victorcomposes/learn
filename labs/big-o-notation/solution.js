/**
 * Items looked at by a scan from the start, until the first item equal to `target`.
 *
 * @param {unknown[]} items
 * @param {unknown} target
 * @returns {number} the number of items looked at
 */
export function linearSteps(items, target) {
  let steps = 0;
  for (let i = 0; i < items.length; i++) {
    steps += 1;
    if (items[i] === target) break;
  }
  return steps;
}

/**
 * Middle looks made by a binary search of a sorted array.
 *
 * @param {number[]} sorted
 * @param {number} target
 * @returns {number} the number of middle looks
 */
export function binarySteps(sorted, target) {
  let lo = 0;
  let hi = sorted.length - 1;
  let steps = 0;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    steps += 1;
    if (sorted[mid] === target) break;
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return steps;
}

/**
 * Comparisons made when every item meets every item, itself included.
 *
 * @param {unknown[]} items
 * @returns {number} the number of comparisons
 */
export function pairSteps(items) {
  let steps = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < items.length; j++) steps += 1;
  }
  return steps;
}
