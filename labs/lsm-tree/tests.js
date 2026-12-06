// Compares by value. Object key order does not matter, array order does.
function canonical(v) {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])]));
  return v;
}

function assertEqual(actual, expected, what) {
  const a = JSON.stringify(canonical(actual));
  const e = JSON.stringify(canonical(expected));
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

const put = (key, value) => ({ key, value });
const del = (key) => ({ key, tombstone: true });

// Wraps a table and counts element reads, to prove a lookup uses the sort order.
function countingTable(entries) {
  let reads = 0;
  const table = new Proxy(entries, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads++;
      return Reflect.get(target, prop, receiver);
    },
  });
  return { table, reads: () => reads };
}

export const tests = [
  {
    name: 'Disjoint keys come out in one sorted run',
    run: async (m) => {
      const newer = [put('sku-12', 5), put('sku-41', 2)];
      const older = [put('sku-07', 9), put('sku-30', 7), put('sku-50', 1)];
      assertEqual(
        m.mergeSSTables(newer, older),
        [put('sku-07', 9), put('sku-12', 5), put('sku-30', 7), put('sku-41', 2), put('sku-50', 1)],
        'merged table',
      );
    },
  },
  {
    name: 'On a key in both tables the newer value wins and appears once',
    run: async (m) => {
      const newer = [put('sku-30', 0)];
      const older = [put('sku-12', 5), put('sku-30', 7), put('sku-41', 2)];
      assertEqual(m.mergeSSTables(newer, older), [put('sku-12', 5), put('sku-30', 0), put('sku-41', 2)], 'merged table');
    },
  },
  {
    name: 'A tombstone in the newer table removes the key entirely',
    run: async (m) => {
      const newer = [del('sku-12'), put('sku-30', 0)];
      const older = [put('sku-12', 5), put('sku-30', 7), put('sku-41', 2)];
      assertEqual(m.mergeSSTables(newer, older), [put('sku-30', 0), put('sku-41', 2)], 'merged table');
    },
  },
  {
    name: 'A newer value beats an older tombstone, and lone tombstones vanish',
    run: async (m) => {
      const newer = [put('sku-12', 6), del('sku-99')];
      const older = [del('sku-12'), del('sku-50')];
      assertEqual(m.mergeSSTables(newer, older), [put('sku-12', 6)], 'merged table');
      assertEqual(m.mergeSSTables([], []), [], 'merge of two empty tables');
    },
  },
  {
    name: 'The merge leaves its inputs unchanged',
    run: async (m) => {
      const newer = [del('sku-12'), put('sku-30', 0)];
      const older = [put('sku-12', 5), put('sku-30', 7)];
      const copy = JSON.stringify([newer, older]);
      m.mergeSSTables(newer, older);
      assertEqual(JSON.stringify([newer, older]), copy, 'inputs after the merge');
    },
  },
  {
    name: 'A read takes the newest entry and stops at a tombstone',
    run: async (m) => {
      const memtable = [put('sku-41', 3)];
      const sst2 = [del('sku-12'), put('sku-30', 0)];
      const sst1 = [put('sku-12', 5), put('sku-30', 7), put('sku-41', 2), put('sku-50', 1)];
      const tables = [memtable, sst2, sst1];
      assertEqual(m.getNewest(tables, 'sku-30'), 0, 'sku-30 (0 in SSTable 2, 7 in SSTable 1)');
      assertEqual(m.getNewest(tables, 'sku-41'), 3, 'sku-41 (3 in the memtable)');
      assertEqual(m.getNewest(tables, 'sku-12'), undefined, 'sku-12 (tombstone in SSTable 2)');
      assertEqual(m.getNewest(tables, 'sku-50'), 1, 'sku-50 (only in SSTable 1)');
      assertEqual(m.getNewest(tables, 'sku-99'), undefined, 'sku-99 (in no table)');
    },
  },
  {
    name: 'A read uses the sort order instead of scanning a table',
    run: async (m) => {
      const entries = Array.from({ length: 1024 }, (_, i) => put(`k${String(i).padStart(4, '0')}`, i));
      const counted = countingTable(entries);
      assertEqual(m.getNewest([counted.table], 'k0777'), 777, 'value of k0777');
      if (counted.reads() > 40) throw new Error(`entries read: expected 40 or fewer for 1024 sorted entries, got ${counted.reads()}`);
    },
  },
  {
    name: 'Reading the merged table gives the same answers as reading both tables',
    run: async (m) => {
      const newer = [put('a', 1), del('c'), put('e', 5)];
      const older = [put('b', 2), put('c', 3), put('e', 4), put('f', 6)];
      const merged = m.mergeSSTables(newer, older);
      for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) {
        assertEqual(m.getNewest([merged], key), m.getNewest([newer, older], key), `value of ${key}`);
      }
    },
  },
];
