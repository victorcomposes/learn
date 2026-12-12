/**
 * Solve a train of meshing gears.
 *
 * - `teeth` lists the teeth of each gear in order. The first gear drives. `rpmIn` and `torqueIn` belong to the first gear.
 * - `ratio` is the teeth of the last gear over the teeth of the first gear.
 * - `rpmOut` is `rpmIn / ratio`. `torqueOut` is `torqueIn * ratio`.
 * - `direction` is `'opposite'` when the last gear turns against the first, else `'same'`. Every mesh reverses it.
 * - Throw a `RangeError` whose message contains "two" when there are fewer than two gears.
 * - Throw a `RangeError` whose message contains "teeth" when any gear has no whole number of teeth above 0.
 *
 * @param {number[]} teeth teeth of each gear in order, the first gear drives
 * @param {number} rpmIn speed of the first gear in turns per minute
 * @param {number} torqueIn torque of the first gear
 * @returns {{ ratio: number, rpmOut: number, torqueOut: number, direction: 'same' | 'opposite' }}
 */
export function gearTrain(teeth, rpmIn, torqueIn) {
  throw new Error('Not implemented');
}
