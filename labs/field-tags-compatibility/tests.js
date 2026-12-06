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
    if (!msg.includes(mustMention)) throw new Error(`${what}: expected an error that says "${mustMention}", got "${msg}"`);
    return;
  }
  throw new Error(`${what}: expected an error, got a normal return`);
}

const hex = (s) => new Uint8Array(s.split(' ').map((h) => parseInt(h, 16)));

// The schema old code (v1) knows: fields 1 and 2 only.
const v1 = {
  1: { name: 'id', type: 'int', default: 0 },
  2: { name: 'customer', type: 'string', default: '' },
};

// The schema new code (v2) knows: v1 plus field 3.
const v2 = { ...v1, 3: { name: 'currency', type: 'string', default: '' } };

export const tests = [
  {
    name: 'Decodes a VARINT field and a LEN field by number',
    run: async (m) => {
      const out = m.decode(hex('08 07 12 04 61 63 6d 65'), v1);
      assertEqual(out, { id: 7, customer: 'acme' }, 'decode of id 7, customer acme');
    },
  },
  {
    name: 'Reads a varint value that spans more than one byte',
    run: async (m) => {
      // 150 = 0x96 0x01: the low 7 bits first, the high bit says "more bytes follow".
      const out = m.decode(hex('08 96 01'), v1);
      assertEqual(out.id, 150, 'id');
    },
  },
  {
    name: 'Tags and lengths are varints too: field 16 and a 200-byte string',
    run: async (m) => {
      // The tag for field 16, LEN is (16 << 3) | 2 = 130, the two-byte varint 82 01.
      const schema = { ...v1, 16: { name: 'note', type: 'string', default: '' } };
      assertEqual(m.decode(hex('82 01 03 61 62 63 08 07'), schema), { id: 7, customer: '', note: 'abc' }, 'decode of field 16 = "abc" and field 1 = 7');
      // The length 200 is the two-byte varint c8 01.
      const long = new Uint8Array([0x12, 0xc8, 0x01, ...new Array(200).fill(0x61), 0x08, 0x07]);
      assertEqual(m.decode(long, v1), { id: 7, customer: 'a'.repeat(200) }, 'decode of a 200-byte customer and id 7');
    },
  },
  {
    name: 'Forward compatibility: old code skips unknown tags that new code reads',
    run: async (m) => {
      // Field 3 (LEN, "EUR") and field 4 (VARINT 5) are new. v1 knows neither, v2 knows field 3.
      const bytes = hex('08 07 1a 03 45 55 52 20 05 12 04 61 63 6d 65');
      assertEqual(m.decode(bytes, v1), { id: 7, customer: 'acme' }, 'v1 decode of a message with fields 3 and 4');
      assertEqual(m.decode(bytes, v2), { id: 7, customer: 'acme', currency: 'EUR' }, 'v2 decode of the same message');
    },
  },
  {
    name: 'Backward compatibility: a missing field reads as its default',
    run: async (m) => {
      const out = m.decode(hex('08 07'), v2);
      assertEqual(out, { id: 7, customer: '', currency: '' }, 'v2 decode of a message with field 1 only');
    },
  },
  {
    name: 'When a field appears twice, the last value wins',
    run: async (m) => {
      const out = m.decode(hex('08 07 08 09'), v1);
      assertEqual(out.id, 9, 'id');
    },
  },
  {
    name: 'A wire type that does not match the schema throws and names the field',
    run: async (m) => {
      // Field 2 was a string. Someone reused number 2 for an int and sent a VARINT.
      assertThrows(() => m.decode(hex('10 05'), v1), 'decode of field 2 as VARINT when the schema says string', 'field 2');
    },
  },
  {
    name: 'A length past the end throws and names the field, and an unsupported wire type throws',
    run: async (m) => {
      assertThrows(() => m.decode(hex('12 09 61 63'), v1), 'decode of a LEN record with length 9 and 2 bytes', 'field 2');
      // 0d is field 1 with wire type 5, which this format does not support.
      assertThrows(() => m.decode(hex('08 07 0d 01 02 03 04'), v1), 'decode of a record with wire type 5', '');
    },
  },
];
