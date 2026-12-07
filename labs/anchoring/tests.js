function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function assertThrows(fn, type, mustContain, what) {
  try {
    fn();
  } catch (e) {
    if (e instanceof type && String(e.message).includes(mustContain)) return;
    throw new Error(`${what}: expected a ${type.name} whose message contains "${mustContain}", got ${e && e.name}: ${e && e.message}`);
  }
  throw new Error(`${what}: expected a ${type.name}, got a normal return`);
}

export const tests = [
  {
    name: 'Median of an odd count is the middle value',
    run: async (m) => {
      assertEqual(m.median([30, 20, 25]), 25, 'median([30, 20, 25])');
    },
  },
  {
    name: 'Median of an even count is the mean of the two middle values',
    run: async (m) => {
      assertEqual(m.median([40, 50, 10, 60]), 45, 'median([40, 50, 10, 60])');
    },
  },
  {
    name: 'Median sorts by number, not by text',
    run: async (m) => {
      assertEqual(m.median([9, 100, 10]), 10, 'median([9, 100, 10])');
    },
  },
  {
    name: 'Median does not change the input list',
    run: async (m) => {
      const xs = [3, 1, 2];
      m.median(xs);
      assertEqual(xs, [3, 1, 2], 'the input after median');
    },
  },
  {
    name: 'Median of an empty list throws',
    run: async (m) => {
      assertThrows(() => m.median([]), RangeError, 'empty', 'median([])');
    },
  },
  {
    name: 'The lesson example: medians 25 and 45 give a gap of 20',
    run: async (m) => {
      assertEqual(m.anchorGap([20, 25, 30], [40, 45, 50]), 20, 'anchorGap');
    },
  },
  {
    name: 'Equal groups give a gap of 0',
    run: async (m) => {
      assertEqual(m.anchorGap([5, 7, 9], [9, 7, 5]), 0, 'anchorGap of equal groups');
    },
  },
];
