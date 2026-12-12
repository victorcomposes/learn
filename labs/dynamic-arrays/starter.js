/**
 * Build a dynamic array on top of fixed-size blocks.
 *
 * - `append(x)` adds x at the end. When size equals capacity it first grows:
 *   a new block with twice the cells, every value copied across, then the old block dropped.
 * - `get(i)` returns the value at index i. It throws a `RangeError` unless 0 <= i < size.
 * - `size()` returns how many values are stored. `capacity()` returns how many cells the block has.
 * - `copies()` returns how many values all grows so far have copied.
 * - Throw a `RangeError` unless `initialCapacity` is a whole number of at least 1.
 *
 * @param {number} initialCapacity the cells of the first block
 * @returns {{ append(x: unknown): void, get(i: number): unknown, size(): number, capacity(): number, copies(): number }}
 */
export function createDynamicArray(initialCapacity) {
  throw new Error('Not implemented');
}
