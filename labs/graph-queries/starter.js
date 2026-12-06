/**
 * Breadth-first traversal: every vertex `start` can reach over edges of type `label`.
 *
 * - `edges`: `[{ from, to, label }]`. Follow only edges whose `label` matches, from `from` to `to`.
 * - Return vertex ids in breadth-first order: all vertices 1 hop away, then 2 hops, and so on.
 *   Within a hop, take the frontier in order, and for each vertex its matching edges in array order.
 * - Each id appears once. `start` is never included, even when a cycle leads back to it.
 * - Must end on graphs with cycles.
 *
 * @param {string} start
 * @param {Array<{ from: string, to: string, label: string }>} edges
 * @param {string} label
 * @returns {string[]}
 */
export function reachable(start, edges, label) {
  throw new Error('Not implemented');
}
