function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertPair(result, expected, what) {
  const got = result && result.pair === null ? 'null' : JSON.stringify(result && result.pair);
  const want = expected === null ? 'null' : JSON.stringify(expected);
  if (got !== want) throw new Error(`${what}: expected pair ${want}, got ${got}`);
}

export const tests = [
  {
    name: 'the lesson row finds 4 + 10 after four sums',
    run: async (m) => {
      const r = m.pairWithSum([1, 4, 5, 7, 10, 12, 15], 14);
      assertPair(r, [1, 4], 'pair');
      assertEqual(r.sums, 4, 'sums');
    },
  },
  {
    name: 'the two ends can be the pair',
    run: async (m) => {
      const r = m.pairWithSum([2, 3, 8, 9], 11);
      assertPair(r, [0, 3], 'pair');
      assertEqual(r.sums, 1, 'sums');
    },
  },
  {
    name: 'no pair returns null after n - 1 sums at most',
    run: async (m) => {
      const r = m.pairWithSum([1, 2, 4, 8, 16], 7);
      assertPair(r, null, 'pair');
      if (!(r.sums <= 4)) throw new Error(`sums: expected at most 4, got ${r.sums}`);
    },
  },
  {
    name: 'a value is never paired with itself',
    run: async (m) => {
      assertPair(m.pairWithSum([1, 5, 9], 10), [0, 2], 'pair of two different cells');
      assertPair(m.pairWithSum([3, 7], 6), null, '3 + 3 needs one cell twice');
    },
  },
  {
    name: 'empty and one-value arrays have no pair',
    run: async (m) => {
      const e = m.pairWithSum([], 3);
      assertPair(e, null, 'empty');
      assertEqual(e.sums, 0, 'sums on empty');
      assertPair(m.pairWithSum([3], 6), null, 'one value');
    },
  },
  {
    name: 'negative values work the same way',
    run: async (m) => {
      assertPair(m.pairWithSum([-8, -3, 0, 2, 5], -1), [1, 3], 'pair');
    },
  },
];
