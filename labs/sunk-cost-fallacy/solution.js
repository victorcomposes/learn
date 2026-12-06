/**
 * Pick the option with the best future net value. `spent` is ignored. The first option wins a tie.
 *
 * @param {{ id: string, spent: number, futureCost: number, futureValue: number }[]} options
 * @returns {string} the id of the best option
 */
export function decide(options) {
  if (options.length === 0) throw new RangeError('decide: options is empty, there is nothing to choose');
  const net = (o) => o.futureValue - o.futureCost;
  let best = options[0];
  for (const o of options.slice(1)) {
    if (net(o) > net(best)) best = o;
  }
  return best.id;
}

/**
 * Check pre-set kill criteria against current values.
 *
 * @param {({ metric: string, max: number } | { metric: string, min: number })[]} criteria
 * @param {Record<string, number>} actuals current value per metric name
 * @returns {{ stop: boolean, breached: string[] }} breached metric names in criteria order
 */
export function killCheck(criteria, actuals) {
  const breached = [];
  for (const c of criteria) {
    if (!(c.metric in actuals)) throw new Error(`killCheck: no actual value for metric "${c.metric}"`);
    const value = actuals[c.metric];
    if ('max' in c ? value > c.max : value < c.min) breached.push(c.metric);
  }
  return { stop: breached.length > 0, breached };
}
