// A table in column layout is an object of equal-length arrays, one per column:
//   { id: [...], day: [...], depot: [...], driver: [...], status: [...], km: [...] }
// Position i in every array belongs to row i.

/**
 * Run-length encode one column. Equal neighbouring values form one run.
 *
 * @param {Array<string | number>} values the column, in row order
 * @returns {Array<{ value: string | number, start: number, count: number }>} the runs in
 *   order. `start` is the 0-based position of the run's first value, `count` its length.
 *   An empty column gives an empty array.
 */
export function runLengthEncode(values) {
  throw new Error('Not implemented');
}

/**
 * Compute SUM(sumColumn) WHERE filterColumn = equals over a table in column layout.
 * Read only `table[filterColumn]` and `table[sumColumn]`. Never touch another column.
 *
 * @param {Record<string, Array<any>>} table
 * @param {string} filterColumn the column to test, such as 'depot'
 * @param {any} equals the value to match with ===, such as 'Leeds'
 * @param {string} sumColumn the numeric column to add up, such as 'km'
 * @returns {number} the sum, or 0 when no row matches
 */
export function sumWhere(table, filterColumn, equals, sumColumn) {
  throw new Error('Not implemented');
}

/**
 * The same query when the filter column is stored as runs. Do not expand the runs back
 * into one value per row: a matching run gives the block of positions to add up in
 * `sumValues`, and a run that does not match is skipped whole.
 *
 * @param {Array<{ value: any, start: number, count: number }>} filterRuns
 * @param {any} equals
 * @param {number[]} sumValues the plain sum column, in the same row order
 * @returns {number}
 */
export function sumWhereRuns(filterRuns, equals, sumValues) {
  throw new Error('Not implemented');
}
