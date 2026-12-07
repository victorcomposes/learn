export function averageChecks(log, news) {
  const hits = log.filter((e) => e.news === news);
  if (hits.length === 0) throw new RangeError(`There are no entries for ${news} news`);
  return hits.reduce((sum, e) => sum + e.checks, 0) / hits.length;
}

export function doubleStandard(log, tolerance) {
  return Math.abs(averageChecks(log, 'bad') - averageChecks(log, 'good')) > tolerance;
}
