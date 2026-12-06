function assertEqual(actual, expected, what) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what}: expected ${e}, got ${a}`);
}

function assertThrows(fn, what, mustMention) {
  try {
    fn();
  } catch (err) {
    if (mustMention && !String(err && err.message).includes(mustMention)) {
      throw new Error(`${what}: expected an error that names "${mustMention}", got "${err && err.message}"`);
    }
    return;
  }
  throw new Error(`${what}: expected an error, got a normal return`);
}

const writerV1 = {
  name: 'Shipment',
  fields: [
    { name: 'id', type: 'long' },
    { name: 'weight', type: 'int' },
    { name: 'carrier', type: 'string' },
  ],
};

// Reader v2: other order, no weight, a new priority field with a default.
const readerV2 = {
  name: 'Shipment',
  fields: [
    { name: 'carrier', type: 'string' },
    { name: 'id', type: 'long' },
    { name: 'priority', type: 'boolean', default: false },
  ],
};

const shipment = () => ({ id: 5, weight: 12, carrier: 'dhl' });

export const tests = [
  {
    name: 'The same schema on both sides returns the same values',
    run: async (m) => {
      assertEqual(m.resolve(shipment(), writerV1, writerV1), { id: 5, weight: 12, carrier: 'dhl' }, 'resolve with writer v1 as reader');
    },
  },
  {
    name: 'Fields are matched by name and come out in reader order',
    run: async (m) => {
      const out = m.resolve(shipment(), writerV1, readerV2);
      assertEqual(Object.keys(out), ['carrier', 'id', 'priority'], 'keys of the resolved record');
    },
  },
  {
    name: 'A writer-only field is dropped and a reader-only field takes its default',
    run: async (m) => {
      const out = m.resolve(shipment(), writerV1, readerV2);
      assertEqual(out, { carrier: 'dhl', id: 5, priority: false }, 'resolve v1 data with reader v2');
    },
  },
  {
    name: 'A default of false, 0, "" or null still counts as a default',
    run: async (m) => {
      const reader = {
        name: 'Shipment',
        fields: [
          { name: 'id', type: 'long' },
          { name: 'zero', type: 'int', default: 0 },
          { name: 'empty', type: 'string', default: '' },
          { name: 'none', type: 'null', default: null },
        ],
      };
      assertEqual(m.resolve(shipment(), writerV1, reader), { id: 5, zero: 0, empty: '', none: null }, 'resolve with falsy defaults');
    },
  },
  {
    name: 'A reader-only field with no default throws and names the field',
    run: async (m) => {
      const readerV3 = { name: 'Shipment', fields: [...readerV2.fields, { name: 'region', type: 'string' }] };
      assertThrows(() => m.resolve(shipment(), writerV1, readerV3), 'resolve v1 data with reader v3', 'region');
    },
  },
  {
    name: 'Different record names throw',
    run: async (m) => {
      const parcel = { ...readerV2, name: 'Parcel' };
      assertThrows(() => m.resolve(shipment(), writerV1, parcel), 'resolve a Shipment with a Parcel reader', 'Parcel');
      assertThrows(() => m.resolve(shipment(), writerV1, parcel), 'resolve a Shipment with a Parcel reader', 'Shipment');
    },
  },
  {
    name: 'A field whose type differs throws',
    run: async (m) => {
      const reader = { name: 'Shipment', fields: [{ name: 'id', type: 'string' }] };
      assertThrows(() => m.resolve(shipment(), writerV1, reader), 'resolve id long as string', 'id');
    },
  },
  {
    name: 'The input record is not changed',
    run: async (m) => {
      const rec = shipment();
      m.resolve(rec, writerV1, readerV2);
      assertEqual(rec, { id: 5, weight: 12, carrier: 'dhl' }, 'record after resolve');
    },
  },
];
