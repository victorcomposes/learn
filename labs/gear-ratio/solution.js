/**
 * Solve a train of meshing gears. Only the first and the last gear set the ratio, and every mesh reverses the direction.
 *
 * @param {number[]} teeth teeth of each gear in order, the first gear drives
 * @param {number} rpmIn speed of the first gear in turns per minute
 * @param {number} torqueIn torque of the first gear
 * @returns {{ ratio: number, rpmOut: number, torqueOut: number, direction: 'same' | 'opposite' }}
 */
export function gearTrain(teeth, rpmIn, torqueIn) {
  if (teeth.length < 2) throw new RangeError('gearTrain: a train needs at least two gears');
  const bad = teeth.find((t) => !Number.isInteger(t) || t <= 0);
  if (bad !== undefined) throw new RangeError(`gearTrain: every gear needs a whole number of teeth above 0, got ${bad}`);
  const ratio = teeth[teeth.length - 1] / teeth[0];
  // shortcut: ideal gears, no friction and no compound gears on a shared shaft, upgrade when a lesson needs losses
  return {
    ratio,
    rpmOut: rpmIn / ratio,
    torqueOut: torqueIn * ratio,
    direction: (teeth.length - 1) % 2 === 0 ? 'same' : 'opposite',
  };
}
