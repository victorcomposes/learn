// An SSTable is an array of entries sorted by key (plain string comparison), each key at most once.
// An entry is `{ key, value }` or a tombstone `{ key, tombstone: true }`.

/**
 * Compaction: merge two SSTables into one new sorted array.
 *
 * - Walk both inputs once, in key order, like the merge step of merge sort.
 * - A key in only one input: keep its entry.
 * - A key in both: keep the entry from `newer` and drop the one from `older`.
 * - Drop every tombstone. A tombstone in `newer` also removes that key's entry in `older`.
 * - Do not change the input arrays.
 *
 * @param {Array<{ key: string, value?: any, tombstone?: true }>} newer the more recent SSTable
 * @param {Array<{ key: string, value?: any, tombstone?: true }>} older the earlier SSTable
 * @returns {Array<{ key: string, value: any }>} the merged SSTable, sorted by key, no tombstones
 */
export function mergeSSTables(newer, older) {
  throw new Error('Not implemented');
}

/**
 * Read: find the current value of `key`.
 *
 * - `tables` is ordered newest first: the memtable, then the newest SSTable, down to the oldest.
 * - Stop at the first table that has an entry for `key`. A tombstone there means not found.
 * - Use the sort order: binary search each table instead of reading every entry.
 *
 * @param {Array<Array<{ key: string, value?: any, tombstone?: true }>>} tables newest first
 * @param {string} key
 * @returns {any} the value, or undefined when the key is missing or deleted
 */
export function getNewest(tables, key) {
  throw new Error('Not implemented');
}
