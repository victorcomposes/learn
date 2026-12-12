function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertWindow(r, start, sum, what) {
  assertEqual(r && r.start, start, `${what} start`);
  assertEqual(r && r.sum, sum, `${what} sum`);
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

export const tests = [
  {
    name: 'the lesson row: the best run of three starts at index 4',
    run: async (m) => {
      assertWindow(m.bestWindow([4, 2, 7, 1, 8, 3, 6], 3), 4, 17, 'k = 3');
    },
  },
  {
    name: 'the first window can be the best',
    run: async (m) => {
      assertWindow(m.bestWindow([9, 8, 1, 1, 1], 2), 0, 17, 'k = 2');
    },
  },
  {
    name: 'a tie keeps the window that starts first',
    run: async (m) => {
      assertWindow(m.bestWindow([5, 1, 5, 1, 5], 2), 0, 6, 'k = 2');
    },
  },
  {
    name: 'width 1 finds the largest value, width n sums the whole row',
    run: async (m) => {
      assertWindow(m.bestWindow([3, 9, 2], 1), 1, 9, 'k = 1');
      assertWindow(m.bestWindow([3, 9, 2], 3), 0, 14, 'k = n');
    },
  },
  {
    name: 'negative values: the best total can be below zero',
    run: async (m) => {
      assertWindow(m.bestWindow([-5, -2, -9, -1], 2), 0, -7, 'k = 2');
    },
  },
  {
    name: 'a width outside 1 to n throws a RangeError',
    run: async (m) => {
      assertThrows(() => m.bestWindow([1, 2, 3], 0), RangeError, 'k = 0');
      assertThrows(() => m.bestWindow([1, 2, 3], 4), RangeError, 'k = 4');
      assertThrows(() => m.bestWindow([1, 2, 3], 1.5), RangeError, 'k = 1.5');
    },
  },
];
