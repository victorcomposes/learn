// A store is `{ file, index }`.
// - `file` stands for the data file: an array of records, only ever appended to.
//   A record is `{ key, value }` or a tombstone `{ key, tombstone: true }`.
// - `index` is the in-memory hash index: a Map from key to the offset (array position)
//   of that key's newest live record.

/**
 * Write: append `{ key, value }` to the end of `store.file`, then point
 * `store.index` at the new record. Never change a record already in the file.
 *
 * @param {{ file: object[], index: Map<string, number> }} store
 * @param {string} key
 * @param {any} value
 * @returns {number} the offset of the new record
 */
export function set(store, key, value) {
  throw new Error('Not implemented');
}

/**
 * Read: look the key up in `store.index` and read the one record at that offset.
 * Never scan the file.
 *
 * @param {{ file: object[], index: Map<string, number> }} store
 * @param {string} key
 * @returns {any} the newest value, or undefined when the key has no live record
 */
export function get(store, key) {
  throw new Error('Not implemented');
}

/**
 * Delete: append the tombstone `{ key, tombstone: true }` and remove the key from the index.
 *
 * @param {{ file: object[], index: Map<string, number> }} store
 * @param {string} key
 * @returns {void}
 */
export function remove(store, key) {
  throw new Error('Not implemented');
}

/**
 * Compaction: replace `store.file` with a new array that holds only the records the
 * index points at, in their original file order. Overwritten records and tombstones go.
 * Replace `store.index` with offsets into the new file.
 *
 * @param {{ file: object[], index: Map<string, number> }} store
 * @returns {number} the number of records dropped
 */
export function compact(store) {
  throw new Error('Not implemented');
}

/**
 * Crash recovery: the index was in memory and is gone. Scan `file` from offset 0 and
 * build a new index. A later record for a key replaces an earlier one. A tombstone
 * removes the key.
 *
 * @param {object[]} file
 * @returns {{ file: object[], index: Map<string, number> }} a store over the same file
 */
export function recover(file) {
  throw new Error('Not implemented');
}
