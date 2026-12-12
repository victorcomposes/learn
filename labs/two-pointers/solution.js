/**
 * Two markers close in from both ends of a sorted array.
 *
 * @param {number[]} a
 * @param {number} target
 */
export function pairWithSum(a, target) {
  let left = 0;
  let right = a.length - 1;
  let sums = 0;
  while (left < right) {
    const sum = a[left] + a[right];
    sums++;
    if (sum === target) return { pair: [left, right], sums };
    if (sum < target) left++;
    else right--;
  }
  return { pair: null, sums };
}
