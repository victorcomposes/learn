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

const nudge = (t, mv) => ({ t, mv });
// A steady drip: one input of `mv` on every tick.
const drip = (mv, n) => Array.from({ length: n }, (_, t) => nudge(t, mv));

export const tests = [
  {
    name: 'The lesson example: three 5 mV nudges at once reach -55 mV and fire',
    run: async (m) => {
      assertEqual(m.spikeTimes([nudge(10, 5), nudge(10, 5), nudge(10, 5)], { duration: 20 }), [10], '-70 + 3 x 5 = -55, equal to the threshold');
      assertEqual(m.spikeTimes([nudge(10, 5), nudge(10, 5)], { duration: 20 }), [], '-70 + 2 x 5 = -60, below the threshold');
    },
  },
  {
    name: 'Nudges far apart fade and never fire',
    run: async (m) => {
      assertEqual(m.spikeTimes([nudge(10, 5), nudge(20, 5), nudge(30, 5)], { duration: 40 }), [], 'three 5 mV nudges, 10 ticks apart');
    },
  },
  {
    name: 'The leak runs before the inputs, one tick at a time',
    run: async (m) => {
      assertEqual(m.spikeTimes([nudge(10, 8), nudge(11, 8)], { duration: 20 }), [11], 'two ticks: -62, then -63 + 8 = -55');
      assertEqual(m.spikeTimes([nudge(10, 8), nudge(12, 8)], { duration: 20 }), [], 'one tick longer: -62, then -64 + 8 = -56');
      assertEqual(m.spikeTimes([nudge(10, 5), nudge(20, 5), nudge(30, 5)], { duration: 40, leak: 0 }), [30], 'with no leak the nudges sum: -65, -60, -55');
    },
  },
  {
    name: 'The leak never takes the voltage below rest',
    run: async (m) => {
      assertEqual(m.spikeTimes([nudge(50, 15)], { duration: 60 }), [50], 'a long wait at rest, then one 15 mV nudge');
    },
  },
  {
    name: 'After a spike the neuron resets and is refractory',
    run: async (m) => {
      const strong = drip(20, 10);
      assertEqual(m.spikeTimes(strong, { duration: 10 }), [0, 3, 6, 9], 'refractory 2: spikes at 0, 3, 6, 9');
      assertEqual(m.spikeTimes(strong, { duration: 10, refractory: 0 }), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 'refractory 0: a spike on every tick');
    },
  },
  {
    name: 'Input order does not matter and a late input is ignored',
    run: async (m) => {
      assertEqual(m.spikeTimes([nudge(11, 8), nudge(10, 8)], { duration: 20 }), [11], 'unsorted inputs');
      assertEqual(m.spikeTimes([nudge(10, 8), nudge(11, 8)], { duration: 11 }), [], 'the input at tick 11 is outside a 11 ms run');
    },
  },
  {
    name: 'A stronger drip gives more spikes in the same time',
    run: async (m) => {
      const weak = m.spikeTimes(drip(2, 100), { duration: 100 });
      const strong = m.spikeTimes(drip(4, 100), { duration: 100 });
      assertEqual(weak, [13, 29, 45, 61, 77, 93], '2 mV on every tick');
      assertEqual(strong.length, 14, '4 mV on every tick');
      assertEqual(strong.slice(0, 3), [4, 11, 18], 'first three spikes of the strong drip');
    },
  },
  {
    name: 'firingRate gives spikes per second',
    run: async (m) => {
      assertEqual(m.firingRate([10, 20], 100), 20, '2 spikes in 100 ms');
      assertEqual(m.firingRate([], 50), 0, 'no spikes');
      assertEqual(m.firingRate([1, 2, 3, 4, 5], 100), 50, '5 spikes in 100 ms');
      assertThrows(() => m.firingRate([1], 0), RangeError, 'duration', 'firingRate with duration 0');
    },
  },
];
