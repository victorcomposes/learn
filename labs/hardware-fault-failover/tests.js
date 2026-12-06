function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function picks(lb, count) {
  return Array.from({ length: count }, () => lb.pick());
}

function fail(lb, node, times) {
  for (let i = 0; i < times; i++) lb.recordCheck(node, false);
}

function pass(lb, node, times) {
  for (let i = 0; i < times; i++) lb.recordCheck(node, true);
}

export const tests = [
  {
    name: 'Two healthy nodes take turns',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2']);
      assertEqual(picks(lb, 4), ['web-1', 'web-2', 'web-1', 'web-2'], 'four picks');
    },
  },
  {
    name: 'One failed check keeps the node in service',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2']);
      fail(lb, 'web-1', 1);
      assertEqual(picks(lb, 2), ['web-1', 'web-2'], 'picks after one failed check for web-1');
    },
  },
  {
    name: 'Two failed checks in a row take the node out of service',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2']);
      fail(lb, 'web-1', 2);
      assertEqual(picks(lb, 3), ['web-2', 'web-2', 'web-2'], 'picks after two failed checks for web-1');
    },
  },
  {
    name: 'A pass between two failures resets the run',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2']);
      lb.recordCheck('web-1', false);
      lb.recordCheck('web-1', true);
      lb.recordCheck('web-1', false);
      assertEqual(picks(lb, 2), ['web-1', 'web-2'], 'picks after fail, pass, fail for web-1');
    },
  },
  {
    name: 'checkAll: only true passes, and a rejected probe fails without stopping the others',
    run: async (m) => {
      const nodes = ['web-1', 'web-2', 'web-3', 'web-4'];
      const lb = m.createBalancer(nodes);
      const probed = [];
      const answers = { 'web-2': true, 'web-3': 1, 'web-4': false };
      const probe = async (node) => {
        probed.push(node);
        await Promise.resolve();
        if (node === 'web-1') throw new Error('timed out after 5 s');
        return answers[node];
      };
      await lb.checkAll(probe);
      await lb.checkAll(probe);
      assertEqual(probed, [...nodes, ...nodes], 'probe calls in order');
      assertEqual(picks(lb, 3), ['web-2', 'web-2', 'web-2'], 'picks after two rounds (web-1 rejects, web-3 returns 1, web-4 returns false)');
    },
  },
  {
    name: 'An unhealthy node needs five passes in a row to return',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2']);
      fail(lb, 'web-1', 2);
      pass(lb, 'web-1', 3);
      fail(lb, 'web-1', 1);
      pass(lb, 'web-1', 4);
      assertEqual(picks(lb, 2), ['web-2', 'web-2'], 'picks after an interrupted run and 4 passes');
      pass(lb, 'web-1', 1);
      assertEqual(new Set(picks(lb, 2)).has('web-1'), true, 'web-1 picked again after 5 passes in a row');
    },
  },
  {
    name: 'With no healthy node the balancer fails open over all nodes',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2']);
      fail(lb, 'web-1', 2);
      fail(lb, 'web-2', 2);
      assertEqual(picks(lb, 3), ['web-1', 'web-2', 'web-1'], 'picks with every node unhealthy');
    },
  },
  {
    name: 'Custom thresholds are respected',
    run: async (m) => {
      const lb = m.createBalancer(['web-1', 'web-2'], { unhealthyThreshold: 3, healthyThreshold: 2 });
      fail(lb, 'web-1', 2);
      assertEqual(picks(lb, 2), ['web-1', 'web-2'], 'picks after 2 of 3 failures');
      fail(lb, 'web-1', 1);
      assertEqual(picks(lb, 2), ['web-2', 'web-2'], 'picks after 3 of 3 failures');
      pass(lb, 'web-1', 2);
      assertEqual(new Set(picks(lb, 2)).has('web-1'), true, 'web-1 picked again after 2 passes');
    },
  },
];
