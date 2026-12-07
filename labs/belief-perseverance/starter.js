/**
 * The reasons of a belief that still stand.
 *
 * - Return the reasons of `belief` that are not in `debunked`, in their order.
 *
 * @param {{ id: string, reasons: string[] }} belief
 * @param {string[]} debunked reason ids found to be false
 * @returns {string[]}
 */
export function standing(belief, debunked) {
  throw new Error('Not implemented');
}

/**
 * The beliefs to decide again.
 *
 * - Return the ids of the beliefs that lost at least one reason, in list order.
 * - Do not change the inputs.
 *
 * @param {{ id: string, reasons: string[] }[]} beliefs
 * @param {string[]} debunked
 * @returns {string[]}
 */
export function toRecheck(beliefs, debunked) {
  throw new Error('Not implemented');
}
