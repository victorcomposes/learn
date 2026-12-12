function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertThrows(fn, ErrorType, what) {
  try {
    fn();
  } catch (e) {
    if (e instanceof ErrorType) return;
    throw new Error(`${what}: expected a ${ErrorType.name}, got ${e && e.name}: ${e && e.message}`);
  }
  throw new Error(`${what}: expected a ${ErrorType.name}, got a normal return`);
}

export const tests = [
  {
    name: 'appends with room left copy nothing',
    run: async (m) => {
      const a = m.createDynamicArray(3);
      [5, 8, 13].forEach((v) => a.append(v));
      assertEqual(a.size(), 3, 'size');
      assertEqual(a.capacity(), 3, 'capacity');
      assertEqual(a.copies(), 0, 'copies');
    },
  },
  {
    name: 'the append into a full array doubles the capacity and copies every value',
    run: async (m) => {
      const a = m.createDynamicArray(3);
      [5, 8, 13, 21].forEach((v) => a.append(v));
      assertEqual(a.capacity(), 6, 'capacity after the grow');
      assertEqual(a.copies(), 3, 'copies');
      assertEqual(a.size(), 4, 'size');
    },
  },
  {
    name: 'the lesson run: six appends from capacity 3',
    run: async (m) => {
      const a = m.createDynamicArray(3);
      [5, 8, 13, 21, 34, 55].forEach((v) => a.append(v));
      assertEqual(a.size(), 6, 'size');
      assertEqual(a.capacity(), 6, 'capacity');
      assertEqual(a.copies(), 3, 'copies');
      assertEqual(a.get(0), 5, 'get(0)');
      assertEqual(a.get(5), 55, 'get(5)');
    },
  },
  {
    name: 'capacity goes 1, 2, 4, 8 and every value survives each grow',
    run: async (m) => {
      const a = m.createDynamicArray(1);
      const caps = [];
      for (let i = 0; i < 8; i++) { a.append(i * 10); caps.push(a.capacity()); }
      assertEqual(caps.join(','), '1,2,4,4,8,8,8,8', 'capacity after each append');
      assertEqual(a.copies(), 7, 'copies');
      for (let i = 0; i < 8; i++) assertEqual(a.get(i), i * 10, `get(${i})`);
    },
  },
  {
    name: 'copies stay below 2n over many appends',
    run: async (m) => {
      const a = m.createDynamicArray(1);
      const n = 1000;
      for (let i = 0; i < n; i++) a.append(i);
      assertEqual(a.copies(), 1023, 'copies for 1000 appends from capacity 1');
      if (!(a.copies() < 2 * n)) throw new Error(`copies: expected fewer than ${2 * n}, got ${a.copies()}`);
    },
  },
  {
    name: 'bad input throws a RangeError',
    run: async (m) => {
      assertThrows(() => m.createDynamicArray(0), RangeError, 'capacity 0');
      assertThrows(() => m.createDynamicArray(1.5), RangeError, 'capacity 1.5');
      const a = m.createDynamicArray(2);
      a.append('x');
      assertThrows(() => a.get(1), RangeError, 'get past the size');
    },
  },
];
