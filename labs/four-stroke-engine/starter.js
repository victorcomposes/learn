/**
 * Name the stroke at a crankshaft angle and say which valves are open.
 *
 * - One cycle lasts 720 degrees, so wrap `degrees` into 0 up to, but not including, 720. A negative angle wraps too.
 * - Intake is 0 up to 180, compression is 180 up to 360, power is 360 up to 540 and exhaust is 540 up to 720.
 * - `stroke` is 'intake', 'compression', 'power' or 'exhaust'. Each valve is 'open' or 'shut'.
 * - The intake valve is open only in intake. The exhaust valve is open only in exhaust.
 * - Throw a `RangeError` whose message contains "degrees" when `degrees` is not a finite number.
 *
 * @param {number} degrees crankshaft angle, 0 at the start of intake
 * @returns {{ stroke: string, intakeValve: string, exhaustValve: string }}
 */
export function strokeAt(degrees) {
  throw new Error('Not implemented');
}

/**
 * Degrees of crankshaft turn between power strokes when the cylinders fire at regular intervals.
 *
 * - The answer is `720 / cylinders`.
 * - Throw a `RangeError` whose message contains "cylinders" when `cylinders` is not a whole number above 0.
 *
 * @param {number} cylinders number of cylinders
 * @returns {number} degrees
 */
export function firingInterval(cylinders) {
  throw new Error('Not implemented');
}

/**
 * Power strokes per second of the whole engine.
 *
 * - `rpm` is crankshaft turns per minute. Each cylinder has one power stroke per 2 turns.
 * - Throw a `RangeError` whose message contains "rpm" when `rpm` is not a finite number above 0.
 * - Throw a `RangeError` whose message contains "cylinders" when `cylinders` is not a whole number above 0.
 *
 * @param {number} rpm crankshaft turns per minute
 * @param {number} cylinders number of cylinders
 * @returns {number} power strokes per second
 */
export function powerStrokesPerSecond(rpm, cylinders) {
  throw new Error('Not implemented');
}
