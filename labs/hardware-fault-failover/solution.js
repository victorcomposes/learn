/**
 * A load balancer that health-checks its nodes and routes only to healthy ones.
 *
 * @param {string[]} nodes node names, in a fixed order
 * @param {{ unhealthyThreshold?: number, healthyThreshold?: number }} [options]
 * @returns {{ recordCheck(node: string, ok: boolean): void, checkAll(probe: (node: string) => Promise<boolean>): Promise<void>, pick(): string }}
 */
export function createBalancer(nodes, { unhealthyThreshold = 2, healthyThreshold = 5 } = {}) {
  const state = new Map(nodes.map((n) => [n, { healthy: true, fails: 0, passes: 0 }]));
  let picks = 0;
  function recordCheck(node, ok) {
    const s = state.get(node);
    if (ok) {
      s.fails = 0;
      s.passes++;
      if (!s.healthy && s.passes >= healthyThreshold) s.healthy = true;
    } else {
      s.passes = 0;
      s.fails++;
      if (s.healthy && s.fails >= unhealthyThreshold) s.healthy = false;
    }
  }
  async function checkAll(probe) {
    for (const node of nodes) {
      let ok = false;
      try {
        ok = (await probe(node)) === true;
      } catch {} // a probe that throws or times out is a failed check
      recordCheck(node, ok);
    }
  }
  function pick() {
    const healthy = nodes.filter((n) => state.get(n).healthy);
    const pool = healthy.length > 0 ? healthy : nodes; // fail open, as an ALB does
    return pool[picks++ % pool.length];
  }
  return { recordCheck, checkAll, pick };
}
