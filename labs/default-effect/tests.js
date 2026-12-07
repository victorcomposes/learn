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

const DEFAULTS = { insurance: true, seat: 'any', email: false };

export const tests = [
  {
    name: 'The lesson example: insurance stays ticked when you do nothing',
    run: async (m) => {
      assertEqual(m.resolve(DEFAULTS, { seat: 'window' }), { insurance: true, seat: 'window', email: false }, 'resolve');
      assertEqual(m.keptDefaults(DEFAULTS, { seat: 'window' }), ['insurance', 'email'], 'keptDefaults');
    },
  },
  {
    name: 'A choice of false still counts as a choice',
    run: async (m) => {
      assertEqual(m.resolve(DEFAULTS, { insurance: false }), { insurance: false, seat: 'any', email: false }, 'resolve with insurance false');
      assertEqual(m.keptDefaults(DEFAULTS, { insurance: false }), ['seat', 'email'], 'keptDefaults with insurance false');
    },
  },
  {
    name: 'Choosing the same value as the default still counts as a choice',
    run: async (m) => {
      assertEqual(m.keptDefaults(DEFAULTS, { insurance: true }), ['seat', 'email'], 'keptDefaults');
    },
  },
  {
    name: 'No choices: every default is kept',
    run: async (m) => {
      assertEqual(m.resolve(DEFAULTS, {}), DEFAULTS, 'resolve with no choices');
      assertEqual(m.keptDefaults(DEFAULTS, {}), ['insurance', 'seat', 'email'], 'keptDefaults with no choices');
    },
  },
  {
    name: 'resolve does not change its inputs',
    run: async (m) => {
      const d = { insurance: true, seat: 'any' };
      const c = { seat: 'window' };
      m.resolve(d, c);
      assertEqual([d, c], [{ insurance: true, seat: 'any' }, { seat: 'window' }], 'the inputs after resolve');
    },
  },
  {
    name: 'An unknown key throws an Error that names it',
    run: async (m) => {
      assertThrows(() => m.resolve(DEFAULTS, { meal: 'veg' }), Error, 'meal', 'resolve with meal');
    },
  },
];
