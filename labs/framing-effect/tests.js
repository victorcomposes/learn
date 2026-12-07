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
    name: 'The lesson example: 75% lean is 25% fat',
    run: async (m) => {
      assertEqual(m.bothWays(75, 'lean', 'fat'), '75% lean, 25% fat', "bothWays(75, 'lean', 'fat')");
    },
  },
  {
    name: 'The edges: 0% and 100%',
    run: async (m) => {
      assertEqual(m.bothWays(100, 'up', 'down'), '100% up, 0% down', "bothWays(100, 'up', 'down')");
      assertEqual(m.bothWays(0, 'saved', 'lost'), '0% saved, 100% lost', "bothWays(0, 'saved', 'lost')");
    },
  },
  {
    name: 'bothWays rejects a percent outside 0 to 100',
    run: async (m) => {
      assertThrows(() => m.bothWays(120, 'up', 'down'), RangeError, '0 to 100', 'bothWays(120)');
      assertThrows(() => m.bothWays(-1, 'up', 'down'), RangeError, '0 to 100', 'bothWays(-1)');
    },
  },
  {
    name: 'The lesson example: 99% up for 30 days is 7.2 hours down',
    run: async (m) => {
      assertEqual(m.hoursDown(99, 30), 7.2, 'hoursDown(99, 30)');
    },
  },
  {
    name: 'hoursDown rounds to 2 decimal places',
    run: async (m) => {
      assertEqual(m.hoursDown(99.9, 30), 0.72, 'hoursDown(99.9, 30)');
      assertEqual(m.hoursDown(99.99, 365), 0.88, 'hoursDown(99.99, 365)');
    },
  },
  {
    name: 'hoursDown: 100% up is 0 hours, 0% up is every hour',
    run: async (m) => {
      assertEqual(m.hoursDown(100, 30), 0, 'hoursDown(100, 30)');
      assertEqual(m.hoursDown(0, 1), 24, 'hoursDown(0, 1)');
    },
  },
  {
    name: 'hoursDown rejects a percent outside 0 to 100',
    run: async (m) => {
      assertThrows(() => m.hoursDown(101, 30), RangeError, '0 to 100', 'hoursDown(101)');
    },
  },
];
