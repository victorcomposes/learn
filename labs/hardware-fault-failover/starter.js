/**
 * A load balancer that health-checks its nodes and routes only to healthy ones.
 *
 * Returns an object with three methods:
 *
 * - `recordCheck(node, ok)`: record one health check result for `node`.
 *   After `unhealthyThreshold` failures in a row, a healthy node becomes unhealthy.
 *   After `healthyThreshold` passes in a row, an unhealthy node becomes healthy.
 *   A result of the other kind resets the run. Every node starts healthy.
 * - `checkAll(probe)`: async. For each node in `nodes` order, `await probe(node)`
 *   and record the result. `true` is a pass. Any other value, or a thrown error, is a failure.
 * - `pick()`: the next node in round-robin order over the healthy nodes, in `nodes` order.
 *   Count calls from 0: call `k` returns `healthy[k % healthy.length]`.
 *   If no node is healthy, fail open: use all `nodes` the same way.
 *
 * @param {string[]} nodes node names, in a fixed order
 * @param {{ unhealthyThreshold?: number, healthyThreshold?: number }} [options] defaults 2 and 5
 * @returns {{ recordCheck(node: string, ok: boolean): void, checkAll(probe: (node: string) => Promise<boolean>): Promise<void>, pick(): string }}
 */
export function createBalancer(nodes, { unhealthyThreshold = 2, healthyThreshold = 5 } = {}) {
  throw new Error('Not implemented');
}
