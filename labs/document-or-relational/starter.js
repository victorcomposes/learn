/**
 * Split an order document into rows for two tables.
 *
 * - `doc` is `{ id, customer, status, lines }`, each line `{ sku, qty, price }`.
 * - Return `{ orders, order_lines }`.
 * - `orders` holds one row: `{ id, customer, status }`.
 * - `order_lines` holds one row per line: `{ order_id, line_no, sku, qty, price }`,
 *   where `line_no` is the 1-based position of the line in `doc.lines`.
 * - Do not change `doc`.
 *
 * @param {{ id: number, customer: string, status: string, lines: Array<{ sku: string, qty: number, price: number }> }} doc
 * @returns {{ orders: Array<{ id: number, customer: string, status: string }>, order_lines: Array<{ order_id: number, line_no: number, sku: string, qty: number, price: number }> }}
 */
export function shred(doc) {
  throw new Error('Not implemented');
}

/**
 * Build the order document back from its rows.
 *
 * - `rows` is `{ orders, order_lines }`. If `orders` does not hold exactly one row,
 *   throw an Error whose message contains "exactly one order row".
 * - Return `{ id, customer, status, lines }`.
 * - `lines`: the line rows whose `order_id` equals the order's `id`, sorted by `line_no`,
 *   each reduced to `{ sku, qty, price }`. No matching rows gives `lines: []`.
 *
 * @param {{ orders: Array<{ id: number, customer: string, status: string }>, order_lines: Array<{ order_id: number, line_no: number, sku: string, qty: number, price: number }> }} rows
 * @returns {{ id: number, customer: string, status: string, lines: Array<{ sku: string, qty: number, price: number }> }}
 */
export function assemble(rows) {
  throw new Error('Not implemented');
}
