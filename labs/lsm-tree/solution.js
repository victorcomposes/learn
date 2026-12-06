// An SSTable is an array of entries sorted by key, each key once.
// An entry is { key, value } or a tombstone { key, tombstone: true }.

/**
 * Compaction of two SSTables into one, in a single pass like the merge step of merge sort.
 * On a key in both, the newer entry wins. Tombstones and the values they hide are dropped.
 */
export function mergeSSTables(newer, older) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < newer.length || j < older.length) {
    let entry;
    if (j >= older.length || (i < newer.length && newer[i].key < older[j].key)) entry = newer[i++];
    else if (i >= newer.length || older[j].key < newer[i].key) entry = older[j++];
    else { entry = newer[i++]; j++; } // same key: the newer entry wins
    if (!entry.tombstone) out.push(entry);
  }
  return out;
}

/**
 * Read: search the tables from newest to oldest and stop at the first entry for the key.
 * A tombstone means not found. Each table is searched by binary search.
 */
export function getNewest(tables, key) {
  for (const table of tables) {
    let lo = 0;
    let hi = table.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (table[mid].key === key) return table[mid].tombstone ? undefined : table[mid].value;
      if (table[mid].key < key) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return undefined;
}
