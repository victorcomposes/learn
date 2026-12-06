// A leaf page is an array of keys in ascending order.
// An interior page is { keys, children }: K separator keys and K + 1 child page ids.
// Child i holds keys greater than keys[i - 1] and at most keys[i].

/**
 * Lookup step: pick the child pointer to follow in an interior page.
 * @returns {number} the index of the first separator >= key, or keys.length
 */
export function findChild(keys, key) {
  let i = 0;
  while (i < keys.length && key > keys[i]) i++;
  return i;
}

/**
 * Insert a key into a leaf page without changing the input array.
 * Room left: { page }. Full: { left, right, separator } where separator is the last key of left.
 */
export function insertIntoLeaf(page, key, capacity) {
  if (page.includes(key)) return { page: [...page] };
  const keys = [...page];
  keys.splice(findChild(keys, key), 0, key);
  if (keys.length <= capacity) return { page: keys };
  const mid = Math.ceil(keys.length / 2);
  const left = keys.slice(0, mid);
  return { left, right: keys.slice(mid), separator: left[left.length - 1] };
}

/**
 * Add the downlink for a split child: the separator and the new right page, just after the
 * child that split. Returns a new interior page and leaves the input unchanged.
 */
export function addDownlink(parent, separator, newChildId) {
  const i = findChild(parent.keys, separator);
  const keys = [...parent.keys];
  const children = [...parent.children];
  keys.splice(i, 0, separator);
  children.splice(i + 1, 0, newChildId);
  return { keys, children };
}
