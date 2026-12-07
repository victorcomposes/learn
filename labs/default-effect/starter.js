/**
 * Resolve a settings form against its defaults.
 *
 * - Return a new object with every key of `defaults`.
 * - Use the value from `choices` when `choices` has the key, and the default otherwise.
 * - Do not change either input.
 * - Throw an `Error` that names the key when `choices` has a key that `defaults` does not have.
 *
 * @param {Record<string, unknown>} defaults
 * @param {Record<string, unknown>} choices
 * @returns {Record<string, unknown>}
 */
export function resolve(defaults, choices) {
  throw new Error('Not implemented');
}

/**
 * List the keys whose final value came from the default.
 *
 * - A key counts as kept when `choices` does not have it.
 * - Return the keys in the key order of `defaults`.
 *
 * @param {Record<string, unknown>} defaults
 * @param {Record<string, unknown>} choices
 * @returns {string[]}
 */
export function keptDefaults(defaults, choices) {
  throw new Error('Not implemented');
}
