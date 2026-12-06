/**
 * Breadth-first traversal: every vertex `start` can reach over edges of type `label`.
 *
 * @param {string} start
 * @param {Array<{ from: string, to: string, label: string }>} edges
 * @param {string} label
 * @returns {string[]}
 */
export function reachable(start, edges, label) {
  // `seen` is the visited set: a vertex is queued at most once, so a cycle cannot loop.
  const seen = new Set([start]);
  const queue = [start];
  const result = [];
  while (queue.length > 0) {
    const v = queue.shift(); // front of the queue keeps the order breadth-first
    for (const e of edges) {
      if (e.from === v && e.label === label && !seen.has(e.to)) {
        seen.add(e.to);
        queue.push(e.to);
        result.push(e.to);
      }
    }
  }
  return result;
}
