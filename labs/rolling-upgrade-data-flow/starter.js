/**
 * The buggy write-back that old code often does: copy the known fields into a new model,
 * apply the changes, save the model.
 *
 * - If `changes` names a field that is not in `knownFields`, throw an error that names that field.
 * - Start from an empty object. Copy each field in `knownFields` that `record` has.
 * - Apply `changes` on top and return the result.
 * - Fields of `record` that are not in `knownFields` are not copied. That is the bug.
 * - Do not change `record`.
 *
 * @param {Record<string, any>} record the stored record, possibly written by newer code
 * @param {Record<string, any>} changes new values for known fields
 * @param {string[]} knownFields the fields this (old) code knows
 * @returns {Record<string, any>} the record to save
 */
export function updateNaive(record, changes, knownFields) {
  throw new Error('Not implemented');
}

/**
 * The safe write-back: keep every field of the record, known or not, and apply the changes.
 *
 * - If `changes` names a field that is not in `knownFields`, throw an error that names that field.
 * - Return a new object with every field of `record`, then `changes` applied on top.
 *   A known field that `record` lacks is added from `changes`.
 * - Do not change `record`.
 *
 * @param {Record<string, any>} record the stored record, possibly written by newer code
 * @param {Record<string, any>} changes new values for known fields
 * @param {string[]} knownFields the fields this (old) code knows
 * @returns {Record<string, any>} the record to save
 */
export function updatePreservingUnknown(record, changes, knownFields) {
  throw new Error('Not implemented');
}
