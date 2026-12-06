/**
 * Avro-style schema resolution for one record that was decoded with the writer's schema.
 *
 * - If the two schemas have different `name`s, throw an error that names both record names.
 * - Walk the reader's fields in the reader's order. Match each one to a writer field by `name`.
 * - Both schemas have the field: if the `type` strings differ, throw an error that names
 *   the field. Otherwise copy the value.
 * - Only the reader has the field: use its `default`. A default may be any value,
 *   including `false`, `0`, `""` or `null`. A field with no `default` key throws,
 *   and the message names the field.
 * - Only the writer has the field: drop it.
 * - Return a new object. Do not change `record`.
 *
 * @param {Record<string, any>} record field values, by name, as the writer wrote them
 * @param {{ name: string, fields: Array<{ name: string, type: string, default?: any }> }} writerSchema
 * @param {{ name: string, fields: Array<{ name: string, type: string, default?: any }> }} readerSchema
 * @returns {Record<string, any>} the record as the reader sees it, keys in reader field order
 */
export function resolve(record, writerSchema, readerSchema) {
  throw new Error('Not implemented');
}
