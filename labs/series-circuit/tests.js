// Float sums and quotients can differ in the last digits, so numbers compare within a tiny tolerance.
function assertClose(actual, expected, what) {
  if (typeof actual !== 'number' || Math.abs(actual - expected) > 1e-9) throw new Error(`${what}: expected ${expected}, got ${actual}`);
}

function assertCloseList(actual, expected, what) {
  if (!Array.isArray(actual) || actual.length !== expected.length) throw new Error(`${what}: expected a list of ${expected.length} numbers ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  expected.forEach((e, i) => assertClose(actual[i], e, `${what}[${i}]`));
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
    name: 'One 9 ohm bulb on 9 V: 9 V / 9 ohm = 1 A',
    run: async (m) => {
      const r = m.seriesCircuit(9, [9]);
      assertClose(r.total, 9, 'total');
      assertClose(r.current, 1, 'current');
      assertCloseList(r.drops, [9], 'drops');
    },
  },
  {
    name: 'Two 9 ohm bulbs: 9 V / 18 ohm = 0.5 A, and each drops 4.5 V',
    run: async (m) => {
      const r = m.seriesCircuit(9, [9, 9]);
      assertClose(r.total, 18, 'total');
      assertClose(r.current, 0.5, 'current');
      assertCloseList(r.drops, [4.5, 4.5], 'drops');
    },
  },
  {
    name: 'Unequal resistors: the drops follow the order and add up to the battery',
    run: async (m) => {
      const r = m.seriesCircuit(12, [10, 20, 30]);
      assertClose(r.total, 60, 'total');
      assertClose(r.current, 0.2, 'current');
      assertCloseList(r.drops, [2, 4, 6], 'drops');
      assertClose(r.drops.reduce((a, b) => a + b, 0), 12, 'sum of the drops');
    },
  },
  {
    name: 'The 350 ohm resistor on the 7 V the LED leaves carries 0.02 A',
    run: async (m) => {
      assertClose(m.seriesCircuit(9 - 2, [350]).current, 0.02, 'current');
    },
  },
  {
    name: 'More resistance means less current',
    run: async (m) => {
      const one = m.seriesCircuit(9, [9]).current;
      const two = m.seriesCircuit(9, [9, 9]).current;
      const three = m.seriesCircuit(9, [9, 9, 9]).current;
      if (!(one > two && two > three)) throw new Error(`expected the current to fall as bulbs are added, got ${one}, ${two}, ${three}`);
    },
  },
  {
    name: 'An empty list throws a RangeError that says it is empty',
    run: async (m) => {
      assertThrows(() => m.seriesCircuit(9, []), RangeError, 'empty', 'seriesCircuit(9, [])');
    },
  },
  {
    name: 'A resistance of 0 or less throws a RangeError that names the resistance',
    run: async (m) => {
      assertThrows(() => m.seriesCircuit(9, [9, 0]), RangeError, 'resistance', 'seriesCircuit(9, [9, 0])');
      assertThrows(() => m.seriesCircuit(9, [-3, 9]), RangeError, 'resistance', 'seriesCircuit(9, [-3, 9])');
    },
  },
  {
    name: 'LED resistor: (9 V - 2 V) / 0.02 A = 350 ohm',
    run: async (m) => {
      assertClose(m.ledResistor(9, 2, 0.02), 350, 'ledResistor(9, 2, 0.02)');
      assertClose(m.ledResistor(5, 2, 0.02), 150, 'ledResistor(5, 2, 0.02)');
      assertClose(m.ledResistor(9, 3.3, 0.01), 570, 'ledResistor(9, 3.3, 0.01)');
    },
  },
  {
    name: 'LED resistor: bad inputs throw a RangeError that names the problem',
    run: async (m) => {
      assertThrows(() => m.ledResistor(2, 2, 0.02), RangeError, 'volts', 'ledResistor(2, 2, 0.02)');
      assertThrows(() => m.ledResistor(1.5, 2, 0.02), RangeError, 'volts', 'ledResistor(1.5, 2, 0.02)');
      assertThrows(() => m.ledResistor(9, 2, 0), RangeError, 'amps', 'ledResistor(9, 2, 0)');
    },
  },
];
