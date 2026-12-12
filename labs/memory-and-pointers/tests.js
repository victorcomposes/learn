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
    name: 'alloc hands out the lowest free address',
    run: async (m) => {
      const mem = m.createMemory(4);
      assertEqual(mem.alloc(42), 0, 'first address');
      assertEqual(mem.alloc('a'), 1, 'second address');
      assertEqual(mem.read(0), 42, 'value at 0');
      assertEqual(mem.read(1), 'a', 'value at 1');
    },
  },
  {
    name: 'write replaces the value in a cell',
    run: async (m) => {
      const mem = m.createMemory(3);
      const x = mem.alloc(1);
      mem.write(x, 99);
      assertEqual(mem.read(x), 99, 'value after write');
    },
  },
  {
    name: 'follow reads the cell the pointer holds',
    run: async (m) => {
      const mem = m.createMemory(8);
      const x = mem.alloc(42);
      const p = mem.alloc(x);
      assertEqual(m.follow(mem, p), 42, 'value at p');
      assertEqual(mem.read(p), x, 'the pointer still holds the address');
    },
  },
  {
    name: 'writeThrough changes the cell the pointer points at',
    run: async (m) => {
      const mem = m.createMemory(8);
      const x = mem.alloc(42);
      const p = mem.alloc(x);
      m.writeThrough(mem, p, 7);
      assertEqual(mem.read(x), 7, 'x after the write');
      assertEqual(mem.read(p), x, 'p is unchanged');
    },
  },
  {
    name: 'two pointers to one cell see each other\'s writes',
    run: async (m) => {
      const mem = m.createMemory(8);
      const x = mem.alloc(42);
      const p = mem.alloc(x);
      const q = mem.alloc(mem.read(p));
      m.writeThrough(mem, q, 5);
      assertEqual(m.follow(mem, p), 5, 'read through p');
    },
  },
  {
    name: 'a null pointer cannot be followed',
    run: async (m) => {
      const mem = m.createMemory(8);
      const x = mem.alloc(42);
      const p = mem.alloc(null);
      assertThrows(() => m.follow(mem, p), TypeError, 'follow null');
      assertThrows(() => m.writeThrough(mem, p, 1), TypeError, 'writeThrough null');
      assertEqual(mem.read(x), 42, 'x is untouched');
    },
  },
  {
    name: 'undefined cannot be stored, because it marks a free cell',
    run: async (m) => {
      const mem = m.createMemory(2);
      assertThrows(() => mem.alloc(undefined), TypeError, 'alloc undefined');
      assertEqual(mem.alloc(null), 0, 'null is a normal value and takes the first cell');
      assertThrows(() => mem.write(0, undefined), TypeError, 'write undefined');
      assertEqual(mem.read(0), null, 'the cell keeps null');
    },
  },
  {
    name: 'addresses outside the memory throw a RangeError',
    run: async (m) => {
      const mem = m.createMemory(2);
      assertThrows(() => mem.read(-1), RangeError, 'read -1');
      assertThrows(() => mem.read(2), RangeError, 'read 2');
      assertThrows(() => mem.write(5, 1), RangeError, 'write 5');
      mem.alloc(1);
      mem.alloc(2);
      assertThrows(() => mem.alloc(3), RangeError, 'alloc when full');
    },
  },
];
