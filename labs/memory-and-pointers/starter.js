/**
 * Build a memory of `size` numbered cells, numbered 0 to `size - 1`.
 *
 * - `alloc(value)` stores `value` in the lowest free cell and returns its address.
 *   It throws a `RangeError` when no cell is free.
 * - `read(address)` returns the value in the cell.
 * - `write(address, value)` replaces the value in the cell.
 * - `read` and `write` throw a `RangeError` for an address outside 0 to `size - 1`.
 * - A free cell holds `undefined`, so a stored value is never `undefined`. `null` is allowed.
 *   `alloc` and `write` throw a `TypeError` when the value is `undefined`.
 *
 * @param {number} size the number of cells
 * @returns {{ alloc(value: unknown): number, read(address: number): unknown, write(address: number, value: unknown): void }}
 */
export function createMemory(size) {
  throw new Error('Not implemented');
}

/**
 * Follow a pointer: read the address stored in the cell `pointer`, then return the value in that cell.
 * Throw a `TypeError` when the pointer holds `null`.
 *
 * @param {{ read(address: number): unknown }} memory
 * @param {number} pointer the address of the pointer cell
 * @returns {unknown} the value the pointer leads to
 */
export function follow(memory, pointer) {
  throw new Error('Not implemented');
}

/**
 * Write `value` at the address stored in the cell `pointer`.
 * Throw a `TypeError` when the pointer holds `null`.
 *
 * @param {{ read(address: number): unknown, write(address: number, value: unknown): void }} memory
 * @param {number} pointer the address of the pointer cell
 * @param {unknown} value the value to store
 * @returns {void}
 */
export function writeThrough(memory, pointer, value) {
  throw new Error('Not implemented');
}
