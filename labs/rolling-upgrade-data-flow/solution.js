function checkChanges(changes, knownFields) {
  for (const name of Object.keys(changes)) {
    if (!knownFields.includes(name)) throw new Error(`cannot change "${name}": this code does not know that field`);
  }
}

/**
 * The buggy write-back: copy the known fields into a new model, apply the changes, save the model.
 *
 * @param {Record<string, any>} record the stored record, possibly written by newer code
 * @param {Record<string, any>} changes new values for known fields
 * @param {string[]} knownFields the fields this (old) code knows
 * @returns {Record<string, any>} the record to save
 */
export function updateNaive(record, changes, knownFields) {
  checkChanges(changes, knownFields);
  const model = {};
  for (const name of knownFields) if (name in record) model[name] = record[name];
  return { ...model, ...changes };
}

/**
 * The safe write-back: keep every field of the record, known or not, and apply the changes.
 *
 * @param {Record<string, any>} record the stored record, possibly written by newer code
 * @param {Record<string, any>} changes new values for known fields
 * @param {string[]} knownFields the fields this (old) code knows
 * @returns {Record<string, any>} the record to save
 */
export function updatePreservingUnknown(record, changes, knownFields) {
  checkChanges(changes, knownFields);
  return { ...record, ...changes };
}
