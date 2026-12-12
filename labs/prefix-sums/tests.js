function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertList(actual, expected, what) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function assertThrows(fn, ErrorType, what) {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErrorType) return;
    throw new Error(`${what}: expected a ${ErrorType.name}, got ${e && e.name}: ${e && e.message}`);
  }
  throw new Error(`${what}: expected a ${ErrorType.name}, got a normal return`);
}

const A = [3, 1, 4, 1, 5, 9];

export const tests = [
  {
    name: 'buildTotals keeps a running total',
    run: async (m) => {
      assertList(m.buildTotals(A), [3, 4, 8, 9, 14, 23], 'totals');
      assertList(m.buildTotals([]), [], 'empty input');
    },
  },
  {
    name: 'buildTotals leaves the input alone',
    run: async (m) => {
      const a = [2, 2, 2];
      m.buildTotals(a);
      assertList(a, [2, 2, 2], 'input after build');
    },
  },
  {
    name: 'rangeSum uses one subtraction for a range inside the row',
    run: async (m) => {
      const t = m.buildTotals(A);
      assertEqual(m.rangeSum(t, 1, 4), 11, 'sum(1, 4)');
      assertEqual(m.rangeSum(t, 3, 5), 15, 'sum(3, 5)');
    },
  },
  {
    name: 'a range that starts at index 0 is the total itself',
    run: async (m) => {
      const t = m.buildTotals(A);
      assertEqual(m.rangeSum(t, 0, 3), 9, 'sum(0, 3)');
      assertEqual(m.rangeSum(t, 0, 0), 3, 'sum(0, 0)');
    },
  },
  {
    name: 'every range agrees with adding the values one by one',
    run: async (m) => {
      const a = [5, -2, 7, 0, -4, 3, 8];
      const t = m.buildTotals(a);
      for (let i = 0; i < a.length; i++) {
        for (let j = i; j < a.length; j++) {
          let walk = 0;
          for (let k = i; k <= j; k++) walk += a[k];
          assertEqual(m.rangeSum(t, i, j), walk, `sum(${i}, ${j})`);
        }
      }
    },
  },
  {
    name: 'a bad range throws a RangeError',
    run: async (m) => {
      const t = m.buildTotals(A);
      assertThrows(() => m.rangeSum(t, -1, 2), RangeError, 'i = -1');
      assertThrows(() => m.rangeSum(t, 3, 2), RangeError, 'i > j');
      assertThrows(() => m.rangeSum(t, 0, 6), RangeError, 'j past the end');
    },
  },
];
