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

export const tests = [
  {
    name: 'The lesson example: the left hand feels 20 degrees warmer',
    run: async (m) => {
      assertEqual(m.feltChanges([10, 30]), [20], 'feltChanges([10, 30])');
    },
  },
  {
    name: 'The lesson example: the right hand feels 15 degrees colder',
    run: async (m) => {
      assertEqual(m.feltChanges([45, 30]), [-15], 'feltChanges([45, 30])');
    },
  },
  {
    name: 'A longer list pairs each value with the one before it',
    run: async (m) => {
      assertEqual(m.feltChanges([3, 2, 5, 5]), [-1, 3, 0], 'feltChanges([3, 2, 5, 5])');
    },
  },
  {
    name: 'Fewer than two values give no changes',
    run: async (m) => {
      assertEqual(m.feltChanges([]), [], 'feltChanges([])');
      assertEqual(m.feltChanges([7]), [], 'feltChanges([7])');
    },
  },
  {
    name: 'Against the yardstick, both bowls are the same',
    run: async (m) => {
      assertEqual(m.againstYardstick([30, 30], 30), [0, 0], 'againstYardstick([30, 30], 30)');
      assertEqual(m.againstYardstick([2, 3, 4], 3), [-1, 0, 1], 'againstYardstick([2, 3, 4], 3)');
    },
  },
  {
    name: 'A yardstick that is not a finite number throws',
    run: async (m) => {
      assertThrows(() => m.againstYardstick([1], NaN), TypeError, 'yardstick', 'againstYardstick with NaN');
      assertThrows(() => m.againstYardstick([1], '3'), TypeError, 'yardstick', "againstYardstick with '3'");
    },
  },
];
