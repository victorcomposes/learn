/**
 * Decode a tiny Protocol Buffers style message: records of tag, then value.
 *
 * - Every number on the wire (tag, int value, length) is a base-128 varint:
 *   each byte holds 7 bits, low bits first, and a byte below 0x80 is the last one.
 * - A tag is `(fieldNumber << 3) | wireType`.
 * - Wire type 0 (VARINT): the value is one varint.
 *   Wire type 2 (LEN): a varint length, then that many bytes of UTF-8 text.
 *   Any other wire type throws.
 * - A LEN record whose length runs past the end of `bytes` throws.
 * - A field number not in `schema` is skipped: read past its value and go on.
 * - A known field whose wire type does not match its schema type throws
 *   (`int` needs wire type 0, `string` needs wire type 2).
 * - If a field number appears more than once, the last value wins.
 * - A schema field with no record in `bytes` gets its `default`.
 * - The error for a mismatched wire type and the error for a length past the end
 *   name the field number as `field <n>`, for example `field 2`.
 *
 * @param {Uint8Array} bytes the encoded message
 * @param {Record<number, { name: string, type: 'int' | 'string', default: number | string }>} schema field number to field
 * @returns {Record<string, number | string>} one entry per schema field, by name
 */
export function decode(bytes, schema) {
  throw new Error('Not implemented');
}
