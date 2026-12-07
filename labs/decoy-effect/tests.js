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

const SMALL = { id: 'small', price: 3, size: 1 };
const MEDIUM = { id: 'medium', price: 7, size: 2 };
const LARGE = { id: 'large', price: 7, size: 3 };

export const tests = [
  {
    name: 'The large dominates the medium: same price, bigger',
    run: async (m) => {
      assertEqual(m.isDominated(MEDIUM, LARGE), true, 'isDominated(medium, large)');
      assertEqual(m.isDominated(LARGE, MEDIUM), false, 'isDominated(large, medium)');
    },
  },
  {
    name: 'A trade-off is not dominance: cheaper but smaller',
    run: async (m) => {
      assertEqual(m.isDominated(SMALL, LARGE), false, 'isDominated(small, large)');
      assertEqual(m.isDominated(LARGE, SMALL), false, 'isDominated(large, small)');
    },
  },
  {
    name: 'An equal option does not dominate',
    run: async (m) => {
      assertEqual(m.isDominated(SMALL, { id: 'twin', price: 3, size: 1 }), false, 'isDominated(small, twin)');
    },
  },
  {
    name: 'The lesson example: cover the medium',
    run: async (m) => {
      assertEqual(m.coverDecoys([SMALL, MEDIUM, LARGE]), ['small', 'large'], 'coverDecoys');
    },
  },
  {
    name: 'No decoy: every option stays, in list order',
    run: async (m) => {
      assertEqual(m.coverDecoys([LARGE, SMALL]), ['large', 'small'], 'coverDecoys([large, small])');
    },
  },
  {
    name: 'coverDecoys does not change the input list',
    run: async (m) => {
      const xs = [SMALL, MEDIUM, LARGE];
      m.coverDecoys(xs);
      assertEqual(xs.map((o) => o.id), ['small', 'medium', 'large'], 'the input after coverDecoys');
    },
  },
  {
    name: 'An empty list throws',
    run: async (m) => {
      assertThrows(() => m.coverDecoys([]), RangeError, 'empty', 'coverDecoys([])');
    },
  },
];
