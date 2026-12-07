export function feltChanges(values) {
  return values.slice(1).map((v, i) => v - values[i]);
}

export function againstYardstick(values, yardstick) {
  if (!Number.isFinite(yardstick)) throw new TypeError(`The yardstick must be a finite number, got ${yardstick}`);
  return values.map((v) => v - yardstick);
}
