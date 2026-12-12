/**
 * Solve a series loop with one battery.
 *
 * - `volts` is the battery voltage. `resistors` lists the resistances in ohm, in order round the loop.
 * - `total` is the sum of the resistances. `current` is `volts / total`. The current is the same in every part.
 * - `drops` lists `current * r` for each resistor, in the same order.
 * - Throw a `RangeError` whose message contains "empty" when `resistors` is empty.
 * - Throw a `RangeError` whose message contains "resistance" when any resistance is 0 or less.
 *
 * @param {number} volts battery voltage
 * @param {number[]} resistors resistances in ohm, in order round the loop
 * @returns {{ total: number, current: number, drops: number[] }}
 */
export function seriesCircuit(volts, resistors) {
  throw new Error('Not implemented');
}

/**
 * Size the resistor that sets an LED's current.
 *
 * - The resistor takes the voltage the LED does not: `volts - ledVolts`.
 * - Throw a `RangeError` whose message contains "volts" when `volts` is not above `ledVolts`.
 * - Throw a `RangeError` whose message contains "amps" when `amps` is 0 or less.
 *
 * @param {number} volts battery voltage
 * @param {number} ledVolts voltage the LED uses
 * @param {number} amps the current the LED needs
 * @returns {number} resistance in ohm
 */
export function ledResistor(volts, ledVolts, amps) {
  throw new Error('Not implemented');
}
