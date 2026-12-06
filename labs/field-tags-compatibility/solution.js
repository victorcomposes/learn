/**
 * Decode a tiny Protocol Buffers style message: records of tag, then value.
 *
 * @param {Uint8Array} bytes the encoded message
 * @param {Record<number, { name: string, type: 'int' | 'string', default: number | string }>} schema field number to field
 * @returns {Record<string, number | string>} one entry per schema field, by name
 */
export function decode(bytes, schema) {
  let pos = 0;
  const varint = () => {
    let value = 0;
    for (let scale = 1; ; scale *= 128) {
      if (pos >= bytes.length) throw new Error('truncated varint');
      const b = bytes[pos++];
      value += (b & 0x7f) * scale;
      if (b < 0x80) return value;
    }
  };
  const out = {};
  for (const field of Object.values(schema)) out[field.name] = field.default;
  while (pos < bytes.length) {
    const tag = varint();
    const number = Math.floor(tag / 8);
    const wireType = tag % 8;
    let value;
    if (wireType === 0) value = varint();
    else if (wireType === 2) {
      const len = varint();
      if (pos + len > bytes.length) throw new Error(`field ${number}: length ${len} runs past the end`);
      value = bytes.subarray(pos, pos + len);
      pos += len;
    } else throw new Error(`field ${number}: unsupported wire type ${wireType}`);
    const field = schema[number];
    if (!field) continue; // unknown tag: the wire type told us how far to skip
    if (wireType !== (field.type === 'int' ? 0 : 2)) throw new Error(`field ${number}: wire type ${wireType} does not match type ${field.type}`);
    out[field.name] = wireType === 0 ? value : new TextDecoder().decode(value);
  }
  return out;
}
