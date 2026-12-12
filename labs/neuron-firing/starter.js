/**
 * Simulate a leaky integrate-and-fire neuron, one tick per millisecond, and return the spike times.
 *
 * - The voltage starts at `rest`. Tick `t` runs for `t` = 0, 1, ... `duration - 1`.
 * - Each tick, first apply the leak: the voltage moves `leak` mV toward `rest` and stops at `rest`.
 * - Then add every input whose `t` equals this tick. Several inputs on one tick all count.
 * - When the voltage is at or above `threshold`, record the tick as a spike and set the voltage to `rest`.
 * - After a spike at tick `t`, the neuron cannot fire at ticks `t + 1` to `t + refractory`. Inputs on those ticks are dropped.
 * - Defaults: `rest` -70, `threshold` -55, `leak` 1, `refractory` 2.
 *
 * @param {{ t: number, mv: number }[]} inputs inputs in mV, in any order, `mv` may be negative
 * @param {{ duration: number, rest?: number, threshold?: number, leak?: number, refractory?: number }} options
 * @returns {number[]} the ticks at which the neuron fires, in rising order
 */
export function spikeTimes(inputs, options) {
  throw new Error('Not implemented');
}

/**
 * The firing rate in spikes per second.
 *
 * - `spikes` holds spike times in ms and `duration` is the length of the recording in ms.
 * - Throw a `RangeError` whose message contains "duration" when `duration` is 0 or less.
 *
 * @param {number[]} spikes spike times in ms
 * @param {number} duration length of the recording in ms
 * @returns {number}
 */
export function firingRate(spikes, duration) {
  throw new Error('Not implemented');
}
