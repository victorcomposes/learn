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

const OLD = { id: 'old', timesSeen: 60, score: 6 };
const NEW = { id: 'new', timesSeen: 1, score: 8 };

export const tests = [
  {
    name: 'The example: the score picks the new one, familiarity picks the old one',
    run: async (m) => {
      assertEqual(m.pickByScore([OLD, NEW]), 'new', 'pickByScore');
      assertEqual(m.familiarityPick([OLD, NEW]), 'old', 'familiarityPick');
    },
  },
  {
    name: 'timesSeen never changes the pick by score',
    run: async (m) => {
      const a = { id: 'a', timesSeen: 1000, score: 3 };
      const b = { id: 'b', timesSeen: 0, score: 4 };
      assertEqual(m.pickByScore([a, b]), 'b', 'pickByScore([a, b])');
    },
  },
  {
    name: 'A tie goes to the option that comes first',
    run: async (m) => {
      const x = { id: 'x', timesSeen: 5, score: 7 };
      const y = { id: 'y', timesSeen: 5, score: 7 };
      assertEqual(m.pickByScore([x, y]), 'x', 'pickByScore([x, y])');
      assertEqual(m.familiarityPick([y, x]), 'y', 'familiarityPick([y, x])');
    },
  },
  {
    name: 'When both picks agree, familiarity did no harm',
    run: async (m) => {
      const p = { id: 'p', timesSeen: 20, score: 9 };
      const q = { id: 'q', timesSeen: 2, score: 5 };
      assertEqual(m.pickByScore([q, p]), m.familiarityPick([q, p]), 'both picks');
    },
  },
  {
    name: 'An empty list throws in both functions',
    run: async (m) => {
      assertThrows(() => m.pickByScore([]), RangeError, 'empty', 'pickByScore([])');
      assertThrows(() => m.familiarityPick([]), RangeError, 'empty', 'familiarityPick([])');
    },
  },
];
