// Key order does not matter: objects are compared with their keys sorted. Array order does.
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]));
  return v;
}

function assertEqual(actual, expected, what) {
  const a = JSON.stringify(canon(actual));
  const e = JSON.stringify(canon(expected));
  if (a !== e) throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

async function assertRejectsWith(promise, expected, what) {
  try {
    await promise;
  } catch (err) {
    if (err === expected) return;
    throw new Error(`${what}: expected the fetch's own error "${expected.message}", got ${JSON.stringify(err && err.message)}`);
  }
  throw new Error(`${what}: expected a rejection, got a normal return`);
}

const ACME = { id: 'S7', name: 'Acme Tools', phone: '555-0107' };
const BOLT = { id: 'S9', name: 'Bolt Ltd', phone: '555-0109' };

// A fake supplier store that records every call. It answers in reverse order to show order does not matter.
function fakeFetch(suppliers = [ACME, BOLT]) {
  const calls = [];
  const fetch = async (ids) => {
    calls.push([...ids]);
    return suppliers.filter((s) => ids.includes(s.id)).reverse();
  };
  return { fetch, calls };
}

function sampleOrders() {
  return [
    { id: 1001, lines: [{ sku: 'A', supplierId: 'S7' }] },
    { id: 1002, lines: [{ sku: 'B', supplierId: 'S7' }] },
    { id: 1003, lines: [{ sku: 'C', supplierId: 'S7' }, { sku: 'D', supplierId: 'S9' }] },
  ];
}

export const tests = [
  {
    name: 'One call with the distinct ids in first-seen order',
    run: async (m) => {
      const store = fakeFetch();
      await m.attachSuppliers(sampleOrders(), store.fetch);
      assertEqual(store.calls, [['S7', 'S9']], 'calls to fetchSuppliersByIds');
    },
  },
  {
    name: 'Each line gets its supplier attached',
    run: async (m) => {
      const store = fakeFetch();
      const result = await m.attachSuppliers(sampleOrders(), store.fetch);
      assertEqual(result, [
        { id: 1001, lines: [{ sku: 'A', supplierId: 'S7', supplier: ACME }] },
        { id: 1002, lines: [{ sku: 'B', supplierId: 'S7', supplier: ACME }] },
        { id: 1003, lines: [{ sku: 'C', supplierId: 'S7', supplier: ACME }, { sku: 'D', supplierId: 'S9', supplier: BOLT }] },
      ], 'orders with suppliers');
    },
  },
  {
    name: 'Many orders still make exactly one call',
    run: async (m) => {
      const store = fakeFetch();
      const orders = [];
      for (let i = 0; i < 100; i++) orders.push({ id: i, lines: [{ sku: 'X', supplierId: i % 2 ? 'S7' : 'S9' }] });
      await m.attachSuppliers(orders, store.fetch);
      assertEqual(store.calls.length, 1, 'number of calls for 100 orders');
      assertEqual(store.calls[0], ['S9', 'S7'], 'ids in the call');
    },
  },
  {
    name: 'A supplier that does not come back is attached as null',
    run: async (m) => {
      const store = fakeFetch([ACME]);
      const result = await m.attachSuppliers(sampleOrders(), store.fetch);
      assertEqual(result[2].lines[1], { sku: 'D', supplierId: 'S9', supplier: null }, 'line with a missing supplier');
    },
  },
  {
    name: 'No ids means no call',
    run: async (m) => {
      const store = fakeFetch();
      const result = await m.attachSuppliers([{ id: 5, lines: [] }], store.fetch);
      assertEqual(store.calls, [], 'calls to fetchSuppliersByIds');
      assertEqual(result, [{ id: 5, lines: [] }], 'result');
      assertEqual(await m.attachSuppliers([], store.fetch), [], 'result for no orders');
    },
  },
  {
    name: 'The input orders are not changed',
    run: async (m) => {
      const orders = sampleOrders();
      await m.attachSuppliers(orders, fakeFetch().fetch);
      assertEqual(orders, sampleOrders(), 'input orders after the call');
    },
  },
  {
    name: 'A failed fetch rejects with the fetch error',
    run: async (m) => {
      const outage = new Error('supplier store unavailable');
      const failing = async () => { throw outage; };
      await assertRejectsWith(m.attachSuppliers(sampleOrders(), failing), outage, 'attachSuppliers when the fetch throws');
    },
  },
];
