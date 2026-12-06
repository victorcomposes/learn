// A table in column layout is an object of equal-length arrays: { depot: [...], km: [...], ... }.
// Position i in every array belongs to row i.

/**
 * Run-length encode a column into runs of equal neighbours: { value, start, count }.
 * `start` is the 0-based position of the run's first value.
 */
export function runLengthEncode(values) {
  const runs = [];
  values.forEach((value, i) => {
    const last = runs[runs.length - 1];
    if (last && last.value === value) last.count++;
    else runs.push({ value, start: i, count: 1 });
  });
  return runs;
}

/**
 * SUM(sumColumn) WHERE filterColumn = equals, reading only those two columns.
 */
export function sumWhere(table, filterColumn, equals, sumColumn) {
  const filter = table[filterColumn];
  const sums = table[sumColumn];
  let total = 0;
  for (let i = 0; i < filter.length; i++) if (filter[i] === equals) total += sums[i];
  return total;
}

/**
 * The same query on a run-length encoded filter column, without expanding the runs:
 * each matching run names a block of positions in the plain sum column.
 */
export function sumWhereRuns(filterRuns, equals, sumValues) {
  let total = 0;
  for (const run of filterRuns) {
    if (run.value !== equals) continue;
    for (let i = run.start; i < run.start + run.count; i++) total += sumValues[i];
  }
  return total;
}
