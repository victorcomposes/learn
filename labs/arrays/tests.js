function assertEqual(actual, expected, what) {
  if (actual !== expected) throw new Error(`${what}: expected ${String(expected)}, got ${String(actual)}`);
}

function assertList(actual, expected, what) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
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

function filled(m, capacity, values) {
  const a = m.createFixedArray(capacity);
  values.forEach((v) => a.append(v));
  return a;
}

export const tests = [
  {
    name: 'append fills the cells in order and get reads them by index',
    run: async (m) => {
      const a = filled(m, 7, [7, 12, 19, 25, 31]);
      assertEqual(a.size(), 5, 'size');
      assertEqual(a.get(3), 25, 'get(3)');
      assertList(a.toArray(), [7, 12, 19, 25, 31], 'toArray');
    },
  },
  {
    name: 'insert in the middle moves the later values right and counts them',
    run: async (m) => {
      const a = filled(m, 7, [7, 12, 19, 25, 31]);
      assertEqual(a.insert(2, 15), 3, 'moves for insert(2, 15)');
      assertList(a.toArray(), [7, 12, 15, 19, 25, 31], 'after insert');
      assertEqual(a.insert(6, 40), 0, 'insert at the end moves nothing');
      assertEqual(a.size(), 7, 'size');
    },
  },
  {
    name: 'insert at index 0 moves every value',
    run: async (m) => {
      const a = filled(m, 5, [1, 2, 3]);
      assertEqual(a.insert(0, 0), 3, 'moves');
      assertList(a.toArray(), [0, 1, 2, 3], 'after insert');
    },
  },
  {
    name: 'remove closes the gap and counts the moves',
    run: async (m) => {
      const a = filled(m, 7, [7, 12, 15, 19, 25, 31]);
      assertEqual(a.remove(1), 4, 'moves for remove(1)');
      assertList(a.toArray(), [7, 15, 19, 25, 31], 'after remove');
      assertEqual(a.remove(4), 0, 'removing the last value moves nothing');
      assertList(a.toArray(), [7, 15, 19, 25], 'after second remove');
    },
  },
  {
    name: 'a full array refuses append and insert',
    run: async (m) => {
      const a = filled(m, 3, [1, 2, 3]);
      assertThrows(() => a.append(4), RangeError, 'append when full');
      assertThrows(() => a.insert(0, 4), RangeError, 'insert when full');
      assertList(a.toArray(), [1, 2, 3], 'nothing changed');
    },
  },
  {
    name: 'indexes out of range throw a RangeError',
    run: async (m) => {
      const a = filled(m, 5, [1, 2]);
      assertThrows(() => a.get(2), RangeError, 'get(2) with size 2');
      assertThrows(() => a.get(-1), RangeError, 'get(-1)');
      assertThrows(() => a.insert(3, 9), RangeError, 'insert(3) with size 2');
      assertThrows(() => a.remove(2), RangeError, 'remove(2) with size 2');
    },
  },
];
