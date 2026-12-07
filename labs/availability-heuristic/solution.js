export function counts(log) {
  const result = {};
  for (const kind of log) result[kind] = (result[kind] || 0) + 1;
  return result;
}

export function mostCommon(log) {
  if (log.length === 0) throw new RangeError('The log is empty');
  let best = null;
  for (const [kind, n] of Object.entries(counts(log))) {
    if (best === null || n > best[1]) best = [kind, n];
  }
  return best[0];
}
