/**
 * Build an array with a fixed number of cells.
 *
 * - `size()` returns how many cells are in use.
 * - `get(i)` returns the value at index i. It throws a `RangeError` unless 0 <= i < size.
 * - `append(x)` writes x into the first free cell.
 * - `insert(i, x)` puts x at index i, moving the later values one cell right.
 *   It accepts 0 <= i <= size and returns how many values moved.
 * - `remove(i)` takes out the value at index i, closes the gap, and returns how many values moved.
 * - `toArray()` returns a copy of the cells in use.
 * - `append` and `insert` throw a `RangeError` when every cell is in use.
 *   `insert` and `remove` throw a `RangeError` for an index out of range.
 * - Move values one cell at a time. Do not call `splice`.
 *
 * @param {number} capacity the number of cells
 * @returns {{ size(): number, get(i: number): unknown, append(x: unknown): void, insert(i: number, x: unknown): number, remove(i: number): number, toArray(): unknown[] }}
 */
export function createFixedArray(capacity) {
  throw new Error('Not implemented');
}
