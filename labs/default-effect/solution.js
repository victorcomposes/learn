export function resolve(defaults, choices) {
  for (const key of Object.keys(choices)) {
    if (!(key in defaults)) throw new Error(`Unknown setting "${key}"`);
  }
  return { ...defaults, ...choices };
}

export function keptDefaults(defaults, choices) {
  return Object.keys(defaults).filter((key) => !(key in choices));
}
