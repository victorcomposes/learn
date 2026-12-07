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

// The lesson log: the database outage came last, so it is the one you remember.
const LOG = ['network', 'other', 'network', 'network', 'other', 'network', 'network', 'other', 'network', 'db'];

export const tests = [
  {
    name: 'The lesson log: 6 network, 3 other, 1 db',
    run: async (m) => {
      assertEqual(m.counts(LOG), { network: 6, other: 3, db: 1 }, 'counts(log)');
    },
  },
  {
    name: 'The lesson log: the network is most common, not the db',
    run: async (m) => {
      assertEqual(m.mostCommon(LOG), 'network', 'mostCommon(log)');
    },
  },
  {
    name: 'Keys keep the order of first appearance',
    run: async (m) => {
      assertEqual(Object.keys(m.counts(['b', 'a', 'b', 'c'])), ['b', 'a', 'c'], 'key order');
    },
  },
  {
    name: 'A tie goes to the kind that showed up first',
    run: async (m) => {
      assertEqual(m.mostCommon(['db', 'net', 'net', 'db']), 'db', 'mostCommon tie');
    },
  },
  {
    name: 'An empty log counts to an empty object and has no most common kind',
    run: async (m) => {
      assertEqual(m.counts([]), {}, 'counts([])');
      assertThrows(() => m.mostCommon([]), RangeError, 'empty', 'mostCommon([])');
    },
  },
];
