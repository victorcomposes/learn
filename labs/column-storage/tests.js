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

// A 9-row sample of a deliveries table, sorted by depot.
function deliveries() {
  return {
    id: [11, 12, 13, 14, 15, 16, 17, 18, 19],
    day: ['Mon', 'Tue', 'Mon', 'Mon', 'Tue', 'Wed', 'Mon', 'Tue', 'Wed'],
    depot: ['Hull', 'Hull', 'Leeds', 'Leeds', 'Leeds', 'Leeds', 'York', 'York', 'York'],
    driver: ['Ana', 'Raj', 'Ana', 'Li', 'Raj', 'Li', 'Tom', 'Tom', 'Ana'],
    status: ['done', 'done', 'done', 'late', 'done', 'done', 'late', 'done', 'done'],
    km: [12, 30, 8, 15, 22, 5, 40, 18, 9],
  };
}

// Records which columns a function reads from the table.
function watched(table) {
  const read = new Set();
  const proxy = new Proxy(table, {
    get(target, prop, receiver) {
      if (typeof prop === 'string') read.add(prop);
      return Reflect.get(target, prop, receiver);
    },
  });
  return { table: proxy, read: () => [...read].sort() };
}

export const tests = [
  {
    name: 'A sorted column becomes one run per distinct value',
    run: async (m) => {
      assertEqual(
        m.runLengthEncode(deliveries().depot),
        [
          { value: 'Hull', start: 0, count: 2 },
          { value: 'Leeds', start: 2, count: 4 },
          { value: 'York', start: 6, count: 3 },
        ],
        'runs of the depot column',
      );
    },
  },
  {
    name: 'An unsorted column gives one run per change, and empty gives none',
    run: async (m) => {
      assertEqual(
        m.runLengthEncode(['done', 'late', 'late', 'done']),
        [
          { value: 'done', start: 0, count: 1 },
          { value: 'late', start: 1, count: 2 },
          { value: 'done', start: 3, count: 1 },
        ],
        'runs of an unsorted column',
      );
      assertEqual(m.runLengthEncode([]), [], 'runs of an empty column');
      assertEqual(m.runLengthEncode([0, 0, 0]), [{ value: 0, start: 0, count: 3 }], 'runs of zeros');
    },
  },
  {
    name: 'sumWhere adds the sum column at the matching positions',
    run: async (m) => {
      const t = deliveries();
      assertEqual(m.sumWhere(t, 'depot', 'Leeds', 'km'), 50, 'SUM(km) WHERE depot = Leeds');
      assertEqual(m.sumWhere(t, 'depot', 'York', 'km'), 67, 'SUM(km) WHERE depot = York');
      assertEqual(m.sumWhere(t, 'depot', 'Bath', 'km'), 0, 'SUM(km) WHERE depot = Bath');
      assertEqual(m.sumWhere(t, 'status', 'late', 'km'), 55, 'SUM(km) WHERE status = late');
    },
  },
  {
    name: 'sumWhere reads only the two columns the query names',
    run: async (m) => {
      const w = watched(deliveries());
      m.sumWhere(w.table, 'depot', 'Leeds', 'km');
      assertEqual(w.read(), ['depot', 'km'], 'columns read');
    },
  },
  {
    name: 'sumWhereRuns matches sumWhere on encoded columns',
    run: async (m) => {
      const t = deliveries();
      const depotRuns = [
        { value: 'Hull', start: 0, count: 2 },
        { value: 'Leeds', start: 2, count: 4 },
        { value: 'York', start: 6, count: 3 },
      ];
      for (const depot of ['Hull', 'Leeds', 'York', 'Bath']) {
        assertEqual(m.sumWhereRuns(depotRuns, depot, t.km), m.sumWhere(t, 'depot', depot, 'km'), `SUM(km) for ${depot}`);
      }
    },
  },
  {
    name: 'sumWhereRuns reads only the positions of matching runs',
    run: async (m) => {
      const km = deliveries().km;
      const touched = [];
      const watchedKm = new Proxy(km, {
        get(target, prop, receiver) {
          if (typeof prop === 'string' && /^\d+$/.test(prop)) touched.push(Number(prop));
          return Reflect.get(target, prop, receiver);
        },
      });
      const runs = m.runLengthEncode(deliveries().depot);
      assertEqual(m.sumWhereRuns(runs, 'Leeds', watchedKm), 50, 'SUM(km) for Leeds');
      assertEqual([...new Set(touched)].sort((a, b) => a - b), [2, 3, 4, 5], 'km positions read');
    },
  },
  {
    name: 'sumWhereRuns skips a non-matching run of a billion rows without expanding it',
    run: async (m) => {
      const km = []; // sparse: only the two Leeds positions exist
      km[1e9] = 5;
      km[1e9 + 1] = 7;
      const runs = [
        { value: 'Hull', start: 0, count: 1e9 },
        { value: 'Leeds', start: 1e9, count: 2 },
      ];
      assertEqual(m.sumWhereRuns(runs, 'Leeds', km), 12, 'SUM(km) for Leeds after a run of 1e9 Hull rows');
    },
  },
  {
    name: 'Encoding an unsorted column still gives the right sum',
    run: async (m) => {
      const t = deliveries();
      const runs = m.runLengthEncode(t.status);
      assertEqual(runs.length, 5, 'runs in the unsorted status column');
      assertEqual(m.sumWhereRuns(runs, 'late', t.km), 55, 'SUM(km) WHERE status = late');
    },
  },
];
