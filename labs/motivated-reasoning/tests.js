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

const SCALE = [{ news: 'bad', checks: 4 }, { news: 'good', checks: 1 }];

export const tests = [
  {
    name: 'The lesson example: bad news 4 checks, good news 1',
    run: async (m) => {
      assertEqual(m.averageChecks(SCALE, 'bad'), 4, "averageChecks(scale, 'bad')");
      assertEqual(m.averageChecks(SCALE, 'good'), 1, "averageChecks(scale, 'good')");
      assertEqual(m.doubleStandard(SCALE, 1), true, 'doubleStandard(scale, 1)');
    },
  },
  {
    name: 'The mean covers every entry of that kind',
    run: async (m) => {
      const log = [{ news: 'bad', checks: 3 }, { news: 'bad', checks: 5 }, { news: 'good', checks: 2 }];
      assertEqual(m.averageChecks(log, 'bad'), 4, "averageChecks(log, 'bad')");
    },
  },
  {
    name: 'The same checks both ways is no double standard',
    run: async (m) => {
      const log = [{ news: 'bad', checks: 4 }, { news: 'good', checks: 4 }];
      assertEqual(m.doubleStandard(log, 0), false, 'doubleStandard(equal, 0)');
    },
  },
  {
    name: 'A gap equal to the tolerance is allowed',
    run: async (m) => {
      const log = [{ news: 'bad', checks: 3 }, { news: 'good', checks: 2 }];
      assertEqual(m.doubleStandard(log, 1), false, 'doubleStandard(gap 1, tolerance 1)');
    },
  },
  {
    name: 'Good news checked harder is a double standard too',
    run: async (m) => {
      const log = [{ news: 'bad', checks: 1 }, { news: 'good', checks: 5 }];
      assertEqual(m.doubleStandard(log, 2), true, 'doubleStandard(good checked harder)');
    },
  },
  {
    name: 'No entries of a kind throws',
    run: async (m) => {
      assertThrows(() => m.averageChecks([{ news: 'bad', checks: 2 }], 'good'), RangeError, 'no entries', "averageChecks(only bad, 'good')");
    },
  },
];
