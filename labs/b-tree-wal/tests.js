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

// Follows the parent to a leaf, the way a lookup walks the tree.
function lookup(m, parent, pages, key) {
  const leaf = pages[parent.children[m.findChild(parent.keys, key)]];
  return leaf.includes(key);
}

export const tests = [
  {
    name: 'findChild follows the first separator that is >= the key',
    run: async (m) => {
      const keys = [250, 300];
      const got = [120, 250, 251, 280, 300, 301, 520].map((k) => m.findChild(keys, k));
      assertEqual(got, [0, 0, 1, 1, 1, 2, 2], 'child indexes for 120, 250, 251, 280, 300, 301, 520');
      assertEqual(m.findChild([], 7), 0, 'child index in a page with no keys');
    },
  },
  {
    name: 'A page with room takes the key in sorted position',
    run: async (m) => {
      assertEqual(m.insertIntoLeaf([120, 250], 190, 4), { page: [120, 190, 250] }, 'insert 190');
      assertEqual(m.insertIntoLeaf([120, 250], 50, 4), { page: [50, 120, 250] }, 'insert 50');
      assertEqual(m.insertIntoLeaf([120, 250, 300], 410, 4), { page: [120, 250, 300, 410] }, 'insert 410 to fill the page');
    },
  },
  {
    name: 'A full page splits into two pages and a separator',
    run: async (m) => {
      assertEqual(
        m.insertIntoLeaf([120, 190, 250, 300], 280, 4),
        { left: [120, 190, 250], right: [280, 300], separator: 250 },
        'insert 280 into a full page of 4',
      );
    },
  },
  {
    name: 'A split keeps every key, in order, on the right side of the separator',
    run: async (m) => {
      const r = m.insertIntoLeaf([10, 20, 30, 40, 50], 35, 5);
      assertEqual([...r.left, ...r.right], [10, 20, 30, 35, 40, 50], 'all keys after the split');
      assertEqual([r.left.length, r.right.length], [3, 3], 'page sizes');
      if (!r.left.every((k) => k <= r.separator) || !r.right.every((k) => k > r.separator)) {
        throw new Error(`separator: expected left keys <= ${r.separator} < right keys, got left ${JSON.stringify(r.left)} right ${JSON.stringify(r.right)}`);
      }
    },
  },
  {
    name: 'Inserts never change the input page, and a duplicate is not added',
    run: async (m) => {
      const page = [120, 190, 250, 300];
      m.insertIntoLeaf(page, 280, 4);
      m.insertIntoLeaf(page, 200, 8);
      assertEqual(page, [120, 190, 250, 300], 'input page after two inserts');
      assertEqual(m.insertIntoLeaf([120, 250], 250, 4), { page: [120, 250] }, 'insert 250 again');
    },
  },
  {
    name: 'addDownlink puts the separator and new page just after the split child',
    run: async (m) => {
      const parent = { keys: [300], children: ['A', 'B'] };
      assertEqual(m.addDownlink(parent, 250, 'N'), { keys: [250, 300], children: ['A', 'N', 'B'] }, 'parent after splitting A');
      assertEqual(m.addDownlink(parent, 520, 'C'), { keys: [300, 520], children: ['A', 'B', 'C'] }, 'parent after splitting B');
      assertEqual(parent, { keys: [300], children: ['A', 'B'] }, 'input parent afterwards');
    },
  },
  {
    name: 'After split and downlink, every key is found by a root-to-leaf lookup',
    run: async (m) => {
      let parent = { keys: [300], children: ['A', 'B'] };
      const pages = { A: [120, 190, 250, 300], B: [410, 520] };
      const r = m.insertIntoLeaf(pages.A, 280, 4);
      pages.A = r.left;
      pages.N = r.right;
      parent = m.addDownlink(parent, r.separator, 'N');
      for (const k of [120, 190, 250, 280, 300, 410, 520]) {
        if (!lookup(m, parent, pages, k)) throw new Error(`lookup ${k}: expected to find it, got a miss`);
      }
    },
  },
  {
    name: 'With no right-links, a moved key is unreachable until the downlink is added',
    run: async (m) => {
      const parent = { keys: [300], children: ['A', 'B'] }; // the downlink is not added yet, and the lab pages have no right-links
      const pages = { A: [120, 190, 250, 300], B: [410, 520] };
      const r = m.insertIntoLeaf(pages.A, 280, 4);
      pages.A = r.left;
      pages.N = r.right;
      assertEqual(lookup(m, parent, pages, 300), false, 'lookup 300 without the downlink finds it');
      assertEqual(lookup(m, m.addDownlink(parent, r.separator, 'N'), pages, 300), true, 'lookup 300 after the downlink is added finds it');
    },
  },
];
