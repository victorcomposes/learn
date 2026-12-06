/**
 * Avro-style schema resolution for one record that was decoded with the writer's schema.
 *
 * @param {Record<string, any>} record field values, by name, as the writer wrote them
 * @param {{ name: string, fields: Array<{ name: string, type: string, default?: any }> }} writerSchema
 * @param {{ name: string, fields: Array<{ name: string, type: string, default?: any }> }} readerSchema
 * @returns {Record<string, any>} the record as the reader sees it, keys in reader field order
 */
export function resolve(record, writerSchema, readerSchema) {
  if (writerSchema.name !== readerSchema.name) {
    throw new Error(`record names differ: writer "${writerSchema.name}", reader "${readerSchema.name}"`);
  }
  const written = new Map(writerSchema.fields.map((f) => [f.name, f]));
  const out = {};
  for (const field of readerSchema.fields) {
    const w = written.get(field.name);
    if (w) {
      if (w.type !== field.type) throw new Error(`field "${field.name}": writer type ${w.type}, reader type ${field.type}`);
      out[field.name] = record[field.name];
    } else if ('default' in field) {
      out[field.name] = field.default; // reader-only field: use the reader's default
    } else {
      throw new Error(`field "${field.name}" is not in the writer's schema and has no default`);
    }
  }
  return out; // writer-only fields were never copied, so they are dropped
}
