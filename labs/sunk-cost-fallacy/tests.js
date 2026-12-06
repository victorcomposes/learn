// Compares with sorted keys, so key order never matters.
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]));
  return v;
}

function assertEqual(actual, expected, what) {
  const a = JSON.stringify(canon(actual));
  const e = JSON.stringify(canon(expected));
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

// The secrets vault from the lesson, in thousands of dollars.
const FINISH = { id: 'finish', spent: 400, futureCost: 300, futureValue: 400 };
const BUY = { id: 'buy', spent: 0, futureCost: 150, futureValue: 400 };

export const tests = [
  {
    name: 'The lesson example: buy nets +250, finish nets +100',
    run: async (m) => {
      assertEqual(m.decide([FINISH, BUY]), 'buy', 'decide([finish, buy])');
      assertEqual(m.decide([BUY, FINISH]), 'buy', 'decide([buy, finish])');
    },
  },
  {
    name: 'Spent money never changes the answer',
    run: async (m) => {
      const a = { id: 'a', spent: 0, futureCost: 100, futureValue: 300 };
      const b = { id: 'b', spent: 500, futureCost: 100, futureValue: 250 };
      assertEqual(m.decide([a, b]), 'a', 'a nets 200, b nets 150 but has 500 spent');
      const c = { id: 'c', spent: 500, futureCost: 100, futureValue: 300 };
      const d = { id: 'd', spent: 0, futureCost: 100, futureValue: 250 };
      assertEqual(m.decide([c, d]), 'c', 'c nets 200 with 500 spent, d nets 150');
    },
  },
  {
    name: 'A tie goes to the option that comes first',
    run: async (m) => {
      const x = { id: 'x', spent: 0, futureCost: 50, futureValue: 150 };
      const y = { id: 'y', spent: 0, futureCost: 0, futureValue: 100 };
      const z = { id: 'z', spent: 0, futureCost: 0, futureValue: 20 };
      assertEqual(m.decide([x, y, z]), 'x', 'x and y both net 100');
      assertEqual(m.decide([z, y, x]), 'y', 'y and x both net 100');
    },
  },
  {
    name: 'When every option loses money, pick the smallest loss',
    run: async (m) => {
      const p = { id: 'p', spent: 0, futureCost: 80, futureValue: 30 };
      const q = { id: 'q', spent: 900, futureCost: 50, futureValue: 30 };
      assertEqual(m.decide([p, q]), 'q', 'p nets -50, q nets -20');
      assertEqual(m.decide([p]), 'p', 'a single option that loses money');
    },
  },
  {
    name: 'An empty list throws a RangeError that says it is empty',
    run: async (m) => {
      assertThrows(() => m.decide([]), RangeError, 'empty', 'decide([])');
    },
  },
  {
    name: 'killCheck: nothing breached, limits are inclusive',
    run: async (m) => {
      const criteria = [{ metric: 'spendK', max: 500 }, { metric: 'servicesMoved', min: 10 }];
      assertEqual(m.killCheck(criteria, { spendK: 500, servicesMoved: 10 }), { stop: false, breached: [] }, 'values equal to the limits');
      assertEqual(m.killCheck([], { spendK: 900 }), { stop: false, breached: [] }, 'no criteria');
    },
  },
  {
    name: 'killCheck: breaches listed in criteria order',
    run: async (m) => {
      const criteria = [{ metric: 'monthsLate', max: 2 }, { metric: 'servicesMoved', min: 10 }, { metric: 'spendK', max: 500 }];
      const actuals = { spendK: 650, servicesMoved: 4, monthsLate: 1 };
      assertEqual(m.killCheck(criteria, actuals), { stop: true, breached: ['servicesMoved', 'spendK'] }, 'two breaches');
    },
  },
  {
    name: 'killCheck: a missing value throws an Error that names the metric',
    run: async (m) => {
      assertThrows(() => m.killCheck([{ metric: 'spendK', max: 500 }, { metric: 'servicesMoved', min: 10 }], { spendK: 100 }), Error, 'servicesMoved', 'killCheck with no servicesMoved');
    },
  },
];
