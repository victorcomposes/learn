// store = { file: Array<{ key, value } | { key, tombstone: true }>, index: Map<key, offset> }

/**
 * Append `{ key, value }` to the end of `store.file` and point the index at it.
 * @returns {number} the offset of the new record
 */
export function set(store, key, value) {
  store.file.push({ key, value });
  const offset = store.file.length - 1;
  store.index.set(key, offset);
  return offset;
}

/**
 * Look the key up in the index and read that one record. Never scan the file.
 * @returns {any} the newest value, or undefined when the key has no live record
 */
export function get(store, key) {
  const offset = store.index.get(key);
  return offset === undefined ? undefined : store.file[offset].value;
}

/** Append a tombstone `{ key, tombstone: true }` and drop the key from the index. */
export function remove(store, key) {
  store.file.push({ key, tombstone: true });
  store.index.delete(key);
}

/**
 * Rewrite the file with only the record each index entry points at, in file order.
 * Replace `store.file` and `store.index`. Return the number of records dropped.
 */
export function compact(store) {
  const offsets = [...store.index.values()].sort((a, b) => a - b);
  const file = offsets.map((offset) => store.file[offset]);
  const dropped = store.file.length - file.length;
  store.file = file;
  store.index = new Map(file.map((record, offset) => [record.key, offset]));
  return dropped;
}

/** Crash recovery: scan the file from the start and rebuild the index. */
export function recover(file) {
  const index = new Map();
  file.forEach((record, offset) => {
    if (record.tombstone) index.delete(record.key);
    else index.set(record.key, offset);
  });
  return { file, index };
}
