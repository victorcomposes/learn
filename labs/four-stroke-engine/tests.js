// Float quotients can differ in the last digits, so numbers compare within a tiny tolerance.
function assertClose(actual, expected, what) {
  if (typeof actual !== 'number' || Math.abs(actual - expected) > 1e-9) throw new Error(`${what}: expected ${expected}, got ${actual}`);
}

function assertState(actual, stroke, intakeValve, exhaustValve, what) {
  const ok = actual && actual.stroke === stroke && actual.intakeValve === intakeValve && actual.exhaustValve === exhaustValve;
  if (!ok) throw new Error(`${what}: expected ${JSON.stringify({ stroke, intakeValve, exhaustValve })}, got ${JSON.stringify(actual)}`);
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
    name: 'Each stroke lasts 180 degrees, in the order intake, compression, power, exhaust',
    run: async (m) => {
      assertState(m.strokeAt(90), 'intake', 'open', 'shut', 'strokeAt(90)');
      assertState(m.strokeAt(270), 'compression', 'shut', 'shut', 'strokeAt(270)');
      assertState(m.strokeAt(400), 'power', 'shut', 'shut', 'strokeAt(400)');
      assertState(m.strokeAt(630), 'exhaust', 'shut', 'open', 'strokeAt(630)');
    },
  },
  {
    name: 'A stroke starts at its boundary: 0, 180, 360 and 540 degrees',
    run: async (m) => {
      assertState(m.strokeAt(0), 'intake', 'open', 'shut', 'strokeAt(0)');
      assertState(m.strokeAt(179.9), 'intake', 'open', 'shut', 'strokeAt(179.9)');
      assertState(m.strokeAt(180), 'compression', 'shut', 'shut', 'strokeAt(180)');
      assertState(m.strokeAt(360), 'power', 'shut', 'shut', 'strokeAt(360)');
      assertState(m.strokeAt(540), 'exhaust', 'shut', 'open', 'strokeAt(540)');
    },
  },
  {
    name: 'The cycle lasts 720 degrees, so the angle wraps: 720 is intake again, and -90 is exhaust',
    run: async (m) => {
      assertState(m.strokeAt(720), 'intake', 'open', 'shut', 'strokeAt(720)');
      assertState(m.strokeAt(1080 + 10), 'power', 'shut', 'shut', 'strokeAt(1090)');
      assertState(m.strokeAt(-90), 'exhaust', 'shut', 'open', 'strokeAt(-90)');
    },
  },
  {
    name: 'A degrees value that is not a finite number throws a RangeError that names degrees',
    run: async (m) => {
      assertThrows(() => m.strokeAt(NaN), RangeError, 'degrees', 'strokeAt(NaN)');
      assertThrows(() => m.strokeAt(Infinity), RangeError, 'degrees', 'strokeAt(Infinity)');
    },
  },
  {
    name: 'Firing interval: 720 degrees / 4 cylinders = 180 degrees',
    run: async (m) => {
      assertClose(m.firingInterval(1), 720, 'firingInterval(1)');
      assertClose(m.firingInterval(2), 360, 'firingInterval(2)');
      assertClose(m.firingInterval(4), 180, 'firingInterval(4)');
      assertClose(m.firingInterval(6), 120, 'firingInterval(6)');
    },
  },
  {
    name: 'Cylinders must be a whole number above 0',
    run: async (m) => {
      assertThrows(() => m.firingInterval(0), RangeError, 'cylinders', 'firingInterval(0)');
      assertThrows(() => m.firingInterval(2.5), RangeError, 'cylinders', 'firingInterval(2.5)');
      assertThrows(() => m.powerStrokesPerSecond(3000, -1), RangeError, 'cylinders', 'powerStrokesPerSecond(3000, -1)');
      assertThrows(() => m.powerStrokesPerSecond(3000, 2.5), RangeError, 'cylinders', 'powerStrokesPerSecond(3000, 2.5)');
    },
  },
  {
    name: 'Power strokes per second: 3000 rpm = 50 turns per second, so 4 cylinders give 100',
    run: async (m) => {
      assertClose(m.powerStrokesPerSecond(3000, 4), 100, 'powerStrokesPerSecond(3000, 4)');
      assertClose(m.powerStrokesPerSecond(3000, 1), 25, 'powerStrokesPerSecond(3000, 1)');
      assertClose(m.powerStrokesPerSecond(1200, 2), 20, 'powerStrokesPerSecond(1200, 2)');
    },
  },
  {
    name: 'An rpm that is not a finite number above 0 throws a RangeError that names rpm',
    run: async (m) => {
      assertThrows(() => m.powerStrokesPerSecond(0, 4), RangeError, 'rpm', 'powerStrokesPerSecond(0, 4)');
      assertThrows(() => m.powerStrokesPerSecond(NaN, 4), RangeError, 'rpm', 'powerStrokesPerSecond(NaN, 4)');
      assertThrows(() => m.powerStrokesPerSecond(Infinity, 4), RangeError, 'rpm', 'powerStrokesPerSecond(Infinity, 4)');
      assertThrows(() => m.powerStrokesPerSecond(-600, 4), RangeError, 'rpm', 'powerStrokesPerSecond(-600, 4)');
    },
  },
];
