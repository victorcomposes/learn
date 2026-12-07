function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

const CAFE = { id: 'avoid-cafe', reasons: ['friend-sick'] };
const COLLEAGUE = { id: 'careless', reasons: ['build-fail-1', 'build-fail-2', 'late-once'] };
const VENDOR = { id: 'slow-vendor', reasons: ['missed-sla'] };

export const tests = [
  {
    name: 'The lesson example: the only reason falls, nothing stands',
    run: async (m) => {
      assertEqual(m.standing(CAFE, ['friend-sick']), [], 'standing(cafe)');
      assertEqual(m.toRecheck([CAFE], ['friend-sick']), ['avoid-cafe'], 'toRecheck([cafe])');
    },
  },
  {
    name: 'Losing some reasons still means: decide again',
    run: async (m) => {
      const gone = ['build-fail-1', 'build-fail-2'];
      assertEqual(m.standing(COLLEAGUE, gone), ['late-once'], 'standing(colleague)');
      assertEqual(m.toRecheck([COLLEAGUE], gone), ['careless'], 'toRecheck([colleague])');
    },
  },
  {
    name: 'Beliefs with every reason standing are not listed',
    run: async (m) => {
      assertEqual(m.toRecheck([CAFE, VENDOR, COLLEAGUE], ['friend-sick']), ['avoid-cafe'], 'toRecheck');
    },
  },
  {
    name: 'Nothing debunked: nothing to recheck',
    run: async (m) => {
      assertEqual(m.toRecheck([CAFE, VENDOR], []), [], 'toRecheck with no debunked reasons');
      assertEqual(m.standing(VENDOR, []), ['missed-sla'], 'standing(vendor)');
    },
  },
  {
    name: 'The inputs do not change',
    run: async (m) => {
      const b = { id: 'x', reasons: ['a', 'b'] };
      m.toRecheck([b], ['a']);
      assertEqual(b, { id: 'x', reasons: ['a', 'b'] }, 'the belief after toRecheck');
    },
  },
];
