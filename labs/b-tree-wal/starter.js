// A leaf page is an array of keys (numbers) in ascending order, each key once.
// An interior page is `{ keys, children }`: K separator keys and K + 1 child page ids.
// Child i holds keys greater than keys[i - 1] and at most keys[i].
// The first child has no lower bound, and the last child has no upper bound.

/**
 * Lookup step: in an interior page, pick the child pointer to follow for `key`.
 *
 * @param {number[]} keys the separator keys of an interior page, ascending
 * @param {number} key the key you are looking for
 * @returns {number} the index of the first separator that is >= key, or keys.length if none is
 */
export function findChild(keys, key) {
  throw new Error('Not implemented');
}

/**
 * Insert `key` into a leaf page that holds at most `capacity` keys.
 *
 * - Never change the input array. Return new arrays.
 * - The key is already in the page: return `{ page }` with the same keys.
 * - Room left: return `{ page }` with the key in sorted position.
 * - The page overflows (capacity + 1 keys): split it. `left` gets the first
 *   Math.ceil(n / 2) of the n sorted keys, `right` gets the rest, and
 *   `separator` is the last key of `left`. Return `{ left, right, separator }`.
 *
 * @param {number[]} page
 * @param {number} key
 * @param {number} capacity
 * @returns {{ page: number[] } | { left: number[], right: number[], separator: number }}
 */
export function insertIntoLeaf(page, key, capacity) {
  throw new Error('Not implemented');
}

/**
 * Update the parent after a child split: insert `separator` into `parent.keys`, and insert
 * `newChildId` into `parent.children` just after the child that split. The child that split
 * is the one `findChild(parent.keys, separator)` picks. Return a new interior page and leave
 * the input unchanged. Assume the parent has room.
 *
 * @param {{ keys: number[], children: string[] }} parent
 * @param {number} separator the separator returned by the split
 * @param {string} newChildId the id of the new right page
 * @returns {{ keys: number[], children: string[] }}
 */
export function addDownlink(parent, separator, newChildId) {
  throw new Error('Not implemented');
}
