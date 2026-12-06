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

const emptyStore = () => ({ file: [], index: new Map() });
const indexOf = (store) => Object.fromEntries(store.index);

// Wraps the file array and counts element reads, to prove a read does not scan.
function countingFile(records) {
  let reads = 0;
  const file = new Proxy(records, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads++;
      return Reflect.get(target, prop, receiver);
    },
  });
  return { file, reads: () => reads };
}

export const tests = [
  {
    name: 'set appends records and the index holds their offsets',
    run: async (m) => {
      const store = emptyStore();
      assertEqual(m.set(store, 'ship-81', 'packed'), 0, 'offset of the first record');
      assertEqual(m.set(store, 'ship-44', 'packed'), 1, 'offset of the second record');
      assertEqual(store.file, [{ key: 'ship-81', value: 'packed' }, { key: 'ship-44', value: 'packed' }], 'file');
      assertEqual(indexOf(store), { 'ship-81': 0, 'ship-44': 1 }, 'index');
    },
  },
  {
    name: 'An overwrite appends a new record and leaves the old one in the file',
    run: async (m) => {
      const store = emptyStore();
      m.set(store, 'ship-81', 'packed');
      m.set(store, 'ship-81', 'sent');
      assertEqual(store.file.length, 2, 'records in the file');
      assertEqual(store.file[0], { key: 'ship-81', value: 'packed' }, 'old record at offset 0');
      assertEqual(indexOf(store), { 'ship-81': 1 }, 'index');
      assertEqual(m.get(store, 'ship-81'), 'sent', 'get after the overwrite');
    },
  },
  {
    name: 'get reads exactly one record: the one the index points at',
    run: async (m) => {
      const store = emptyStore();
      for (let i = 0; i < 50; i++) m.set(store, `ship-${i}`, `v${i}`);
      m.set(store, 'ship-7', 'sent');
      m.set(store, 'ship-8', 'sent'); // ship-7's newest record is not the last one
      const counted = countingFile(store.file);
      store.file = counted.file;
      assertEqual(m.get(store, 'ship-7'), 'sent', 'value of ship-7');
      assertEqual(counted.reads(), 1, 'file records read by one get');
      assertEqual(m.get(store, 'ship-999'), undefined, 'value of a missing key');
      assertEqual(counted.reads(), 1, 'file records read in total after also looking up a missing key');
    },
  },
  {
    name: 'remove appends a tombstone and the key reads as missing',
    run: async (m) => {
      const store = emptyStore();
      m.set(store, 'ship-81', 'packed');
      m.remove(store, 'ship-81');
      assertEqual(store.file[1], { key: 'ship-81', tombstone: true }, 'record at offset 1');
      assertEqual(m.get(store, 'ship-81'), undefined, 'get after remove');
    },
  },
  {
    name: 'compact keeps only live records in file order and fixes the offsets',
    run: async (m) => {
      const store = emptyStore();
      m.set(store, 'ship-81', 'packed');
      m.set(store, 'ship-44', 'packed');
      m.set(store, 'ship-81', 'sent');
      m.set(store, 'ship-12', 'packed');
      m.remove(store, 'ship-12');
      assertEqual(m.compact(store), 3, 'records dropped');
      assertEqual(store.file, [{ key: 'ship-44', value: 'packed' }, { key: 'ship-81', value: 'sent' }], 'file after compact');
      assertEqual(indexOf(store), { 'ship-44': 0, 'ship-81': 1 }, 'index after compact');
      assertEqual([m.get(store, 'ship-81'), m.get(store, 'ship-12')], ['sent', undefined], 'reads after compact');
    },
  },
  {
    name: 'Crash: recover rebuilds the index from the file alone',
    run: async (m) => {
      const store = emptyStore();
      m.set(store, 'ship-81', 'packed');
      m.set(store, 'ship-44', 'packed');
      m.set(store, 'ship-81', 'sent');
      m.remove(store, 'ship-44');
      m.set(store, 'ship-12', 'packed');
      const before = indexOf(store);
      const restarted = m.recover(store.file); // the old index is lost with the process
      assertEqual(indexOf(restarted), before, 'rebuilt index');
      assertEqual([m.get(restarted, 'ship-81'), m.get(restarted, 'ship-44')], ['sent', undefined], 'reads after recovery');
    },
  },
  {
    name: 'Writes after recovery and compaction keep working',
    run: async (m) => {
      const restarted = m.recover([{ key: 'a', value: 1 }, { key: 'a', value: 2 }, { key: 'b', tombstone: true }]);
      m.compact(restarted);
      assertEqual(restarted.file, [{ key: 'a', value: 2 }], 'file after compact');
      assertEqual(m.set(restarted, 'b', 3), 1, 'offset of the next append');
      assertEqual([m.get(restarted, 'a'), m.get(restarted, 'b')], [2, 3], 'reads');
    },
  },
];
