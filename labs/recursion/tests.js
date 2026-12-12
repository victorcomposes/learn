function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${expected}, got ${actual}`);
}

function assertRangeError(fn, what) {
  try {
    fn();
  } catch (e) {
    if (e instanceof RangeError) return;
    throw new Error(`${what}: expected a RangeError, got ${e && e.name}: ${e && e.message}`);
  }
  throw new Error(`${what}: expected a RangeError, got a normal return`);
}

export const tests = [
  {
    name: 'factorial of small numbers',
    run: async (m) => {
      assertEqual(m.factorial(4), 24, '4!');
      assertEqual(m.factorial(5), 120, '5!');
      assertEqual(m.factorial(10), 3628800, '10!');
    },
  },
  {
    name: 'factorial of 0 and 1 is 1',
    run: async (m) => {
      assertEqual(m.factorial(0), 1, '0!');
      assertEqual(m.factorial(1), 1, '1!');
    },
  },
  {
    name: 'factorial rejects bad input with a RangeError',
    run: async (m) => {
      assertRangeError(() => m.factorial(-1), 'factorial(-1)');
      assertRangeError(() => m.factorial(2.5), 'factorial(2.5)');
    },
  },
  {
    name: 'factorialWithStack returns the value and the peak frames',
    run: async (m) => {
      const r = m.factorialWithStack(4);
      assertEqual(r.value, 24, 'value for 4');
      assertEqual(r.peak, 4, 'peak frames for 4');
    },
  },
  {
    name: 'factorialWithStack handles 0 and 1 with one frame',
    run: async (m) => {
      assertEqual(m.factorialWithStack(0).value, 1, 'value for 0');
      assertEqual(m.factorialWithStack(0).peak, 1, 'peak for 0');
      assertEqual(m.factorialWithStack(1).peak, 1, 'peak for 1');
    },
  },
  {
    name: 'both versions agree and the explicit stack goes far deeper than recursion can',
    run: async (m) => {
      for (let n = 0; n <= 15; n++) assertEqual(m.factorialWithStack(n).value, m.factorial(n), `value for ${n}`);
      assertEqual(m.factorialWithStack(1_000_000).peak, 1_000_000, 'peak for one million, far deeper than the call stack allows');
      assertRangeError(() => m.factorialWithStack(-3), 'factorialWithStack(-3)');
    },
  },
];
