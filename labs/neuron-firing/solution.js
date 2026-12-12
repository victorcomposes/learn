/**
 * Simulate a leaky integrate-and-fire neuron, one tick per millisecond, and return the spike times.
 *
 * @param {{ t: number, mv: number }[]} inputs inputs in mV, in any order, `mv` may be negative
 * @param {{ duration: number, rest?: number, threshold?: number, leak?: number, refractory?: number }} options
 * @returns {number[]} the ticks at which the neuron fires, in rising order
 */
export function spikeTimes(inputs, options) {
  const { duration, rest = -70, threshold = -55, leak = 1, refractory = 2 } = options;
  let v = rest;
  let blockedUntil = -1;
  const spikes = [];
  for (let t = 0; t < duration; t++) {
    v = v > rest ? Math.max(rest, v - leak) : Math.min(rest, v + leak);
    if (t <= blockedUntil) continue;
    for (const input of inputs) if (input.t === t) v += input.mv;
    if (v >= threshold) {
      spikes.push(t);
      v = rest;
      blockedUntil = t + refractory;
    }
  }
  return spikes;
}

/**
 * The firing rate in spikes per second.
 *
 * @param {number[]} spikes spike times in ms
 * @param {number} duration length of the recording in ms
 * @returns {number}
 */
export function firingRate(spikes, duration) {
  if (!(duration > 0)) throw new RangeError('firingRate: duration must be above 0 ms');
  return (spikes.length * 1000) / duration;
}
