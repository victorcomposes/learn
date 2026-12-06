// Key order is not part of the contract, so objects compare with sorted keys.
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0))) : x));

function assertEqual(actual, expected, what) {
  const a = canon(actual);
  const e = canon(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function assertThrows(fn, what, mustMention) {
  try {
    fn();
  } catch (err) {
    const msg = String(err && err.message);
    if (!msg.includes(mustMention)) throw new Error(`${what}: expected an error that names "${mustMention}", got "${msg}"`);
    return;
  }
  throw new Error(`${what}: expected an error, got a normal return`);
}

// Orders v1 knows id and status. Orders v2 also writes giftNote.
const V1_FIELDS = ['id', 'status'];
const writtenByV2 = () => ({ id: 9, status: 'packed', giftNote: 'Happy birthday' });

export const tests = [
  {
    name: 'The naive write-back loses a field that old code does not know',
    run: async (m) => {
      const saved = m.updateNaive(writtenByV2(), { status: 'shipped' }, V1_FIELDS);
      assertEqual(saved, { id: 9, status: 'shipped' }, 'record saved by the naive update');
    },
  },
  {
    name: 'The preserving write-back keeps the unknown field and applies the change',
    run: async (m) => {
      const saved = m.updatePreservingUnknown(writtenByV2(), { status: 'shipped' }, V1_FIELDS);
      assertEqual(saved, { id: 9, status: 'shipped', giftNote: 'Happy birthday' }, 'record saved by the preserving update');
    },
  },
  {
    name: 'Neither update changes the record it was given',
    run: async (m) => {
      const rec = writtenByV2();
      m.updateNaive(rec, { status: 'shipped' }, V1_FIELDS);
      m.updatePreservingUnknown(rec, { status: 'shipped' }, V1_FIELDS);
      assertEqual(rec, writtenByV2(), 'record after both updates');
    },
  },
  {
    name: 'Changing a field this code does not know throws',
    run: async (m) => {
      assertThrows(() => m.updatePreservingUnknown(writtenByV2(), { giftNote: '' }, V1_FIELDS), 'updatePreservingUnknown of giftNote by v1', 'giftNote');
      assertThrows(() => m.updateNaive(writtenByV2(), { giftNote: '' }, V1_FIELDS), 'updateNaive of giftNote by v1', 'giftNote');
    },
  },
  {
    name: 'A known field missing from the record is added from the changes',
    run: async (m) => {
      const saved = m.updatePreservingUnknown({ id: 3, giftNote: 'Thanks' }, { status: 'new' }, V1_FIELDS);
      assertEqual(saved, { id: 3, giftNote: 'Thanks', status: 'new' }, 'record saved');
    },
  },
  {
    name: 'Rolling update: v2 writes, v1 updates, v2 reads the gift note back',
    run: async (m) => {
      const table = new Map([[9, writtenByV2()]]);
      // A v1 pod handles "mark shipped" while v2 pods also serve.
      table.set(9, m.updatePreservingUnknown(table.get(9), { status: 'shipped' }, V1_FIELDS));
      assertEqual(table.get(9).giftNote, 'Happy birthday', 'giftNote v2 reads after the v1 write-back');

      const naiveTable = new Map([[9, writtenByV2()]]);
      naiveTable.set(9, m.updateNaive(naiveTable.get(9), { status: 'shipped' }, V1_FIELDS));
      assertEqual(naiveTable.get(9).giftNote, undefined, 'giftNote v2 reads after a naive v1 write-back');
    },
  },
];
