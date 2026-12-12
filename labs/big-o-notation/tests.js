function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${expected}, got ${actual}`);
}

const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);

export const tests = [
  {
    name: 'linearSteps stops at the first match',
    run: async (m) => {
      assertEqual(m.linearSteps([5, 3, 8, 1], 8), 3, 'target at the third place');
      assertEqual(m.linearSteps([5, 3, 8, 1], 5), 1, 'target at the first place');
    },
  },
  {
    name: 'linearSteps costs the full length for a missing target',
    run: async (m) => {
      assertEqual(m.linearSteps([5, 3, 8, 1], 9), 4, 'missing target');
      assertEqual(m.linearSteps([], 1), 0, 'empty array');
    },
  },
  {
    name: 'binarySteps counts the middle looks',
    run: async (m) => {
      const a = upTo(8);
      assertEqual(m.binarySteps(a, 4), 1, 'target at the first middle');
      assertEqual(m.binarySteps(a, 1), 3, 'target 1 in 1..8');
      assertEqual(m.binarySteps(a, 8), 4, 'target 8 in 1..8');
      assertEqual(m.binarySteps([], 1), 0, 'empty array');
    },
  },
  {
    name: 'doubling the input adds one look to binarySteps',
    run: async (m) => {
      const small = m.binarySteps(upTo(1024), 0);
      const big = m.binarySteps(upTo(2048), 0);
      assertEqual(small, 10, 'a missing target in 1024 items');
      assertEqual(big - small, 1, 'extra looks for twice the items');
    },
  },
  {
    name: 'pairSteps counts every pair',
    run: async (m) => {
      assertEqual(m.pairSteps([1, 2, 3]), 9, 'three items');
      assertEqual(m.pairSteps(upTo(8)), 64, 'eight items');
      assertEqual(m.pairSteps([]), 0, 'empty array');
    },
  },
  {
    name: 'doubling the input doubles linearSteps and quadruples pairSteps',
    run: async (m) => {
      assertEqual(m.linearSteps(upTo(2000), 0), 2 * m.linearSteps(upTo(1000), 0), 'linear growth');
      assertEqual(m.pairSteps(upTo(40)), 4 * m.pairSteps(upTo(20)), 'quadratic growth');
    },
  },
];
