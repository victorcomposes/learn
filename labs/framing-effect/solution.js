function checkPercent(p) {
  if (p < 0 || p > 100) throw new RangeError(`The percent must be 0 to 100, got ${p}`);
}

export function bothWays(percent, goodWord, badWord) {
  checkPercent(percent);
  return `${percent}% ${goodWord}, ${100 - percent}% ${badWord}`;
}

export function hoursDown(uptimePercent, days) {
  checkPercent(uptimePercent);
  // Round: 100 - 99.9 is not exactly 0.1 in floating point.
  return Math.round(days * 24 * (100 - uptimePercent)) / 100;
}
