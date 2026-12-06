function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function assertClose(actual, expected, tolerance, what) {
  if (typeof actual !== 'number' || Math.abs(actual - expected) > tolerance) {
    throw new Error(`${what}: expected ${expected} (within ${tolerance}), got ${actual}`);
  }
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

// The 20 request latencies (ms) from the lesson, in arrival order.
const LESSON = [12, 9, 400, 10, 14, 11, 8, 13, 10, 1200, 12, 15, 11, 9, 16, 10, 13, 12, 14, 11];

export const tests = [
  {
    name: 'p50, p90, p91, p95 and p99 of the lesson sample',
    run: async (m) => {
      assertEqual(m.percentile(LESSON, 50), 12, 'p50');
      assertEqual(m.percentile(LESSON, 90), 16, 'p90');
      assertEqual(m.percentile(LESSON, 91), 400, 'p91 (rank ceil(18.2) = 19)');
      assertEqual(m.percentile(LESSON, 95), 400, 'p95');
      assertEqual(m.percentile(LESSON, 99), 1200, 'p99');
    },
  },
  {
    name: "Unsorted input works and the caller's array is unchanged",
    run: async (m) => {
      const sample = [30, 10, 40, 20];
      assertEqual(m.percentile(sample, 50), 20, 'p50 of [30, 10, 40, 20]');
      assertEqual(m.percentile(sample, 99), 40, 'p99 of [30, 10, 40, 20]');
      assertEqual(sample, [30, 10, 40, 20], 'the sample after the calls');
    },
  },
  {
    name: 'Numbers sort by value, not as strings',
    run: async (m) => {
      assertEqual(m.percentile([100, 9, 20, 3], 25), 3, 'p25 of [100, 9, 20, 3]');
      assertEqual(m.percentile([100, 9, 20, 3], 75), 20, 'p75 of [100, 9, 20, 3]');
    },
  },
  {
    name: 'Matches the worked example in RFC 2330',
    run: async (m) => {
      const sample = [-2, 7, 7, 4, 18, -5];
      assertEqual(m.percentile(sample, 50), 4, 'p50');
      assertEqual(m.percentile(sample, 25), -2, 'p25');
      assertEqual(m.percentile(sample, 100), 18, 'p100');
    },
  },
  {
    name: 'The rank does not drift in floating point',
    run: async (m) => {
      const oneToHundred = Array.from({ length: 100 }, (_, i) => i + 1);
      assertEqual(m.percentile(oneToHundred, 7), 7, 'p7 of 1..100');
      assertEqual(m.percentile(oneToHundred, 14), 14, 'p14 of 1..100');
    },
  },
  {
    name: 'An empty sample or a p out of range throws a RangeError',
    run: async (m) => {
      assertRangeError(() => m.percentile([], 50), 'percentile([], 50)');
      assertRangeError(() => m.percentile([1, 2], 0), 'percentile([1, 2], 0)');
      assertRangeError(() => m.percentile([1, 2], 101), 'percentile([1, 2], 101)');
      assertRangeError(() => m.percentile([1, 2], -5), 'percentile([1, 2], -5)');
    },
  },
  {
    name: 'fanOutSlowChance matches the numbers in The Tail at Scale',
    run: async (m) => {
      assertClose(m.fanOutSlowChance(0.01, 1), 0.01, 1e-9, '1% slow, 1 call');
      assertClose(m.fanOutSlowChance(0.01, 100), 0.634, 0.001, '1% slow, 100 calls');
      assertClose(m.fanOutSlowChance(0.0001, 2000), 0.181, 0.001, '0.01% slow, 2,000 calls');
    },
  },
  {
    name: 'fanOutSlowChance edge cases',
    run: async (m) => {
      assertClose(m.fanOutSlowChance(0.01, 0), 0, 1e-12, 'no calls');
      assertClose(m.fanOutSlowChance(0, 500), 0, 1e-12, 'calls that are never slow');
      assertClose(m.fanOutSlowChance(1, 3), 1, 1e-12, 'calls that are always slow');
    },
  },
];
