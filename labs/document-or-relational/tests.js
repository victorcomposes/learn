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

function assertThrows(fn, text, what) {
  try {
    fn();
  } catch (err) {
    const msg = err && err.message;
    if (typeof msg === 'string' && msg.includes(text)) return;
    throw new Error(`${what}: expected an Error whose message contains "${text}", got ${JSON.stringify(msg)}`);
  }
  throw new Error(`${what}: expected an Error, got a normal return`);
}

function order1001() {
  return {
    id: 1001,
    customer: 'C-7',
    status: 'open',
    lines: [
      { sku: 'A', qty: 2, price: 5 },
      { sku: 'B', qty: 1, price: 12 },
      { sku: 'C', qty: 4, price: 3 },
    ],
  };
}

export const tests = [
  {
    name: 'shred makes one order row without the lines',
    run: async (m) => {
      const rows = m.shred(order1001());
      assertEqual(rows.orders, [{ id: 1001, customer: 'C-7', status: 'open' }], 'orders rows');
    },
  },
  {
    name: 'shred makes one line row per line, numbered from 1',
    run: async (m) => {
      const rows = m.shred(order1001());
      assertEqual(rows.order_lines, [
        { order_id: 1001, line_no: 1, sku: 'A', qty: 2, price: 5 },
        { order_id: 1001, line_no: 2, sku: 'B', qty: 1, price: 12 },
        { order_id: 1001, line_no: 3, sku: 'C', qty: 4, price: 3 },
      ], 'order_lines rows');
    },
  },
  {
    name: 'shred does not change the document',
    run: async (m) => {
      const doc = order1001();
      m.shred(doc);
      assertEqual(doc, order1001(), 'document after shred');
    },
  },
  {
    name: 'assemble restores line order from line_no, not from row order',
    run: async (m) => {
      const doc = m.assemble({
        orders: [{ id: 1001, customer: 'C-7', status: 'open' }],
        order_lines: [
          { order_id: 1001, line_no: 3, sku: 'C', qty: 4, price: 3 },
          { order_id: 1001, line_no: 1, sku: 'A', qty: 2, price: 5 },
          { order_id: 1001, line_no: 2, sku: 'B', qty: 1, price: 12 },
        ],
      });
      assertEqual(doc, order1001(), 'assembled document');
    },
  },
  {
    name: 'assemble ignores line rows of other orders',
    run: async (m) => {
      const doc = m.assemble({
        orders: [{ id: 1001, customer: 'C-7', status: 'open' }],
        order_lines: [
          { order_id: 1002, line_no: 1, sku: 'Z', qty: 9, price: 1 },
          { order_id: 1001, line_no: 1, sku: 'A', qty: 2, price: 5 },
        ],
      });
      assertEqual(doc.lines, [{ sku: 'A', qty: 2, price: 5 }], 'lines of order 1001');
    },
  },
  {
    name: 'An order with no lines round-trips to lines: []',
    run: async (m) => {
      const empty = { id: 7, customer: 'C-1', status: 'draft', lines: [] };
      const rows = m.shred(empty);
      assertEqual(rows.order_lines, [], 'order_lines rows');
      assertEqual(m.assemble(rows), empty, 'assembled document');
    },
  },
  {
    name: 'assemble(shred(doc)) returns the same document',
    run: async (m) => {
      assertEqual(m.assemble(m.shred(order1001())), order1001(), 'round trip');
    },
  },
  {
    name: 'assemble throws unless there is exactly one order row',
    run: async (m) => {
      assertThrows(() => m.assemble({ orders: [], order_lines: [] }), 'exactly one order row', 'assemble with no order row');
      assertThrows(() => m.assemble({
        orders: [{ id: 1, customer: 'a', status: 'open' }, { id: 2, customer: 'b', status: 'open' }],
        order_lines: [],
      }), 'exactly one order row', 'assemble with two order rows');
    },
  },
];
