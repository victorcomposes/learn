function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

const WEEK = ['late', 'on time', 'on time', 'late', 'on time'];
const isLate = (d) => d === 'late';
const addTwo = ([a, b, c]) => b === a + 2 && c === b + 2;
const goingUp = ([a, b, c]) => a < b && b < c;

export const tests = [
  {
    name: 'The lesson example: late 2 days, on time 3 days',
    run: async (m) => {
      assertEqual(m.tally(WEEK, isLate), { fit: 2, against: 3 }, 'tally(week)');
    },
  },
  {
    name: 'tally of no cases is zero and zero',
    run: async (m) => {
      assertEqual(m.tally([], isLate), { fit: 0, against: 0 }, 'tally([])');
    },
  },
  {
    name: 'Tests that fit both the guess and the rule reveal nothing',
    run: async (m) => {
      assertEqual(m.revealing([[8, 10, 12], [20, 22, 24]], addTwo, goingUp), [], 'revealing(8 10 12, 20 22 24)');
    },
  },
  {
    name: 'The lesson example: 1, 2, 3 shows the guess is wrong',
    run: async (m) => {
      assertEqual(m.revealing([[8, 10, 12], [1, 2, 3]], addTwo, goingUp), [[1, 2, 3]], 'revealing(8 10 12, 1 2 3)');
    },
  },
  {
    name: 'A test both reject also reveals nothing',
    run: async (m) => {
      assertEqual(m.revealing([[6, 4, 2], [1, 5, 9]], addTwo, goingUp), [[1, 5, 9]], 'revealing(6 4 2, 1 5 9)');
    },
  },
  {
    name: 'revealing keeps list order and does not change the input',
    run: async (m) => {
      const ts = [[3, 7, 8], [2, 4, 6], [1, 2, 3]];
      assertEqual(m.revealing(ts, addTwo, goingUp), [[3, 7, 8], [1, 2, 3]], 'revealing order');
      assertEqual(ts.length, 3, 'the input length after revealing');
    },
  },
];
