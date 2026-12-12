/**
 * Solve a series loop with one battery. The current is the same in every part, and each drop is `current * r`.
 *
 * @param {number} volts battery voltage
 * @param {number[]} resistors resistances in ohm, in order round the loop
 * @returns {{ total: number, current: number, drops: number[] }}
 */
export function seriesCircuit(volts, resistors) {
  if (resistors.length === 0) throw new RangeError('seriesCircuit: resistors is empty, there is no loop to solve');
  const bad = resistors.find((r) => !(r > 0));
  if (bad !== undefined) throw new RangeError(`seriesCircuit: every resistance must be above 0, got ${bad}`);
  const total = resistors.reduce((sum, r) => sum + r, 0);
  const current = volts / total;
  return { total, current, drops: resistors.map((r) => current * r) };
}

/**
 * Size the resistor that sets an LED's current. It takes the voltage the LED does not.
 *
 * @param {number} volts battery voltage
 * @param {number} ledVolts voltage the LED uses
 * @param {number} amps the current the LED needs
 * @returns {number} resistance in ohm
 */
export function ledResistor(volts, ledVolts, amps) {
  if (!(volts > ledVolts)) throw new RangeError(`ledResistor: volts (${volts}) must be above the LED's ${ledVolts}`);
  if (!(amps > 0)) throw new RangeError(`ledResistor: amps must be above 0, got ${amps}`);
  return (volts - ledVolts) / amps;
}
