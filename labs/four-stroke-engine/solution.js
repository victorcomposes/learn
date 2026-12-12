const STROKES = ['intake', 'compression', 'power', 'exhaust'];

/**
 * Name the stroke at a crankshaft angle and say which valves are open. Each valve opens and shuts exactly at a stroke boundary.
 *
 * @param {number} degrees crankshaft angle, 0 at the start of intake, any finite number
 * @returns {{ stroke: string, intakeValve: string, exhaustValve: string }}
 */
export function strokeAt(degrees) {
  if (!Number.isFinite(degrees)) throw new RangeError(`strokeAt: degrees must be a finite number, got ${degrees}`);
  const n = Math.floor((((degrees % 720) + 720) % 720) / 180);
  return { stroke: STROKES[n], intakeValve: n === 0 ? 'open' : 'shut', exhaustValve: n === 3 ? 'open' : 'shut' };
}

function checkCylinders(cylinders, fn) {
  if (!Number.isInteger(cylinders) || cylinders < 1) throw new RangeError(`${fn}: cylinders must be a whole number above 0, got ${cylinders}`);
}

/**
 * Degrees of crankshaft turn between power strokes when the cylinders fire at regular intervals.
 *
 * @param {number} cylinders number of cylinders
 * @returns {number} degrees
 */
export function firingInterval(cylinders) {
  checkCylinders(cylinders, 'firingInterval');
  return 720 / cylinders;
}

/**
 * Power strokes per second of the whole engine. Each cylinder has one power stroke per 2 crankshaft turns.
 *
 * @param {number} rpm crankshaft turns per minute
 * @param {number} cylinders number of cylinders
 * @returns {number} power strokes per second
 */
export function powerStrokesPerSecond(rpm, cylinders) {
  if (!(Number.isFinite(rpm) && rpm > 0)) throw new RangeError(`powerStrokesPerSecond: rpm must be a finite number above 0, got ${rpm}`);
  checkCylinders(cylinders, 'powerStrokesPerSecond');
  return (rpm / 60) * (cylinders / 2);
}
