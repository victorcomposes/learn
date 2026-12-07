export function tally(cases, fits) {
  const fit = cases.filter(fits).length;
  return { fit, against: cases.length - fit };
}

export function revealing(tests, guess, rule) {
  return tests.filter((t) => guess(t) !== rule(t));
}
