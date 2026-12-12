// Float quotients can differ in the last digits, so numbers compare within a tiny tolerance.
function assertClose(actual, expected, what) {
  if (typeof actual !== 'number' || Math.abs(actual - expected) > 1e-9) throw new Error(`${what}: expected ${expected}, got ${actual}`);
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
    name: 'Motor lift: 40 teeth / 10 teeth = 4, so 1200 rpm becomes 300 rpm and 0.5 N m becomes 2 N m',
    run: async (m) => {
      const r = m.gearTrain([10, 40], 1200, 0.5);
      assertClose(r.ratio, 4, 'ratio');
      assertClose(r.rpmOut, 300, 'rpmOut');
      assertClose(r.torqueOut, 2, 'torqueOut');
      if (r.direction !== 'opposite') throw new Error(`direction: expected "opposite", got ${r.direction}`);
    },
  },
  {
    name: 'Bike flat gear: 15 teeth / 30 teeth = 0.5, so the speed doubles and the torque halves',
    run: async (m) => {
      const r = m.gearTrain([30, 15], 60, 1);
      assertClose(r.ratio, 0.5, 'ratio');
      assertClose(r.rpmOut, 120, 'rpmOut');
      assertClose(r.torqueOut, 0.5, 'torqueOut');
    },
  },
  {
    name: 'Bike hill gear: 30 teeth / 30 teeth = 1, so nothing changes',
    run: async (m) => {
      const r = m.gearTrain([30, 30], 60, 1);
      assertClose(r.ratio, 1, 'ratio');
      assertClose(r.rpmOut, 60, 'rpmOut');
      assertClose(r.torqueOut, 1, 'torqueOut');
    },
  },
  {
    name: 'A middle gear is an idler: the ratio stays 4 and the direction becomes the same',
    run: async (m) => {
      const r = m.gearTrain([10, 20, 40], 1200, 0.5);
      assertClose(r.ratio, 4, 'ratio');
      assertClose(r.rpmOut, 300, 'rpmOut');
      assertClose(r.torqueOut, 2, 'torqueOut');
      if (r.direction !== 'same') throw new Error(`direction: expected "same", got ${r.direction}`);
    },
  },
  {
    name: 'The direction flips at every mesh: 2 gears opposite, 3 same, 4 opposite, 5 same',
    run: async (m) => {
      const want = ['opposite', 'same', 'opposite', 'same'];
      want.forEach((w, i) => {
        const teeth = Array.from({ length: i + 2 }, () => 20);
        const got = m.gearTrain(teeth, 100, 1).direction;
        if (got !== w) throw new Error(`${teeth.length} gears: expected direction "${w}", got ${got}`);
      });
    },
  },
  {
    name: 'The power stays the same: rpmOut x torqueOut = rpmIn x torqueIn',
    run: async (m) => {
      for (const teeth of [[10, 40], [30, 15], [12, 36, 18], [8, 24, 12, 48]]) {
        const r = m.gearTrain(teeth, 900, 3);
        assertClose(r.rpmOut * r.torqueOut, 900 * 3, `power for ${JSON.stringify(teeth)}`);
      }
    },
  },
  {
    name: 'Fewer than two gears throws a RangeError that says two',
    run: async (m) => {
      assertThrows(() => m.gearTrain([], 100, 1), RangeError, 'two', 'gearTrain([])');
      assertThrows(() => m.gearTrain([20], 100, 1), RangeError, 'two', 'gearTrain([20])');
    },
  },
  {
    name: 'A gear without a whole number of teeth above 0 throws a RangeError that says teeth',
    run: async (m) => {
      assertThrows(() => m.gearTrain([10, 0], 100, 1), RangeError, 'teeth', 'gearTrain([10, 0])');
      assertThrows(() => m.gearTrain([-10, 40], 100, 1), RangeError, 'teeth', 'gearTrain([-10, 40])');
      assertThrows(() => m.gearTrain([10, 2.5], 100, 1), RangeError, 'teeth', 'gearTrain([10, 2.5])');
    },
  },
];
