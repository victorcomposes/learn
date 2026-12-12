function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function assertRangeError(fn, what) {
  try {
    fn();
  } catch (e) {
    if (e instanceof RangeError) return;
    throw new Error(`${what}: expected a RangeError, got ${e && e.name}: ${e && e.message}`);
  }
  throw new Error(`${what}: expected a RangeError, got a normal return`);
}

export const tests = [
  {
    name: 'maxValue finds the largest number',
    run: async (m) => {
      assertEqual(m.maxValue([3, 9, 2, 7]), 9, 'four numbers');
      assertEqual(m.maxValue([5]), 5, 'one number');
      assertEqual(m.maxValue([-8, -3, -9]), -3, 'negative numbers');
      assertEqual(m.maxValue([1, 2, 3, 4, 5, 6, 7]), 7, 'odd length');
    },
  },
  {
    name: 'maxValue keeps the input and rejects an empty array',
    run: async (m) => {
      const items = [4, 1, 8, 2];
      m.maxValue(items);
      assertEqual(items, [4, 1, 8, 2], 'the input array');
      assertRangeError(() => m.maxValue([]), 'maxValue([])');
    },
  },
  {
    name: 'levels counts the levels of the split tree',
    run: async (m) => {
      assertEqual(m.levels(1), 1, 'levels(1)');
      assertEqual(m.levels(2), 2, 'levels(2)');
      assertEqual(m.levels(8), 4, 'levels(8)');
      assertEqual(m.levels(5), 4, 'levels(5)');
      assertEqual(m.levels(1024), 11, 'levels(1024)');
    },
  },
  {
    name: 'workPerLevel adds up the sizes at each depth',
    run: async (m) => {
      assertEqual(m.workPerLevel(8), [8, 8, 8, 8], 'workPerLevel(8)');
      assertEqual(m.workPerLevel(1), [1], 'workPerLevel(1)');
      assertEqual(m.workPerLevel(5), [5, 5, 5, 2], 'workPerLevel(5)');
      assertEqual(m.workPerLevel(6), [6, 6, 6, 4], 'workPerLevel(6)');
    },
  },
  {
    name: 'workPerLevel has one entry for each level',
    run: async (m) => {
      for (const n of [1, 2, 3, 7, 16, 100]) assertEqual(m.workPerLevel(n).length, m.levels(n), `entries for ${n}`);
    },
  },
  {
    name: 'levels and workPerLevel reject bad input with a RangeError',
    run: async (m) => {
      assertRangeError(() => m.levels(0), 'levels(0)');
      assertRangeError(() => m.levels(2.5), 'levels(2.5)');
      assertRangeError(() => m.workPerLevel(0), 'workPerLevel(0)');
    },
  },
];
