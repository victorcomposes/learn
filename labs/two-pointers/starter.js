/**
 * Find two values in a sorted array that add up to `target`, with two markers.
 *
 * - `a` holds numbers in ascending order.
 * - Start with left at index 0 and right at the last index. Stop on a match.
 *   When the sum is too small, move left one place right. When it is too big, move right one place left.
 *   Stop when the markers meet.
 * - Return `{ pair, sums }`. `pair` is `[left, right]` with left < right, or `null` when no pair exists.
 *   `sums` is how many sums the scan checked.
 *
 * @param {number[]} a sorted ascending
 * @param {number} target
 * @returns {{ pair: [number, number] | null, sums: number }}
 */
export function pairWithSum(a, target) {
  throw new Error('Not implemented');
}
