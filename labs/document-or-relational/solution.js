/**
 * Split an order document into rows for two tables.
 *
 * @param {{ id: number, customer: string, status: string, lines: Array<{ sku: string, qty: number, price: number }> }} doc
 * @returns {{ orders: Array<{ id: number, customer: string, status: string }>, order_lines: Array<{ order_id: number, line_no: number, sku: string, qty: number, price: number }> }}
 */
export function shred(doc) {
  const { id, customer, status, lines } = doc;
  return {
    orders: [{ id, customer, status }],
    // The array position is the only record of line order, so it becomes a column.
    order_lines: lines.map(({ sku, qty, price }, i) => ({ order_id: id, line_no: i + 1, sku, qty, price })),
  };
}

/**
 * Build the order document back from its rows.
 *
 * @param {{ orders: Array<{ id: number, customer: string, status: string }>, order_lines: Array<{ order_id: number, line_no: number, sku: string, qty: number, price: number }> }} rows
 * @returns {{ id: number, customer: string, status: string, lines: Array<{ sku: string, qty: number, price: number }> }}
 */
export function assemble(rows) {
  if (rows.orders.length !== 1) throw new Error(`expected exactly one order row, got ${rows.orders.length}`);
  const { id, customer, status } = rows.orders[0];
  const lines = rows.order_lines
    .filter((r) => r.order_id === id)
    // Rows arrive in no fixed order: line_no restores the array order.
    .sort((a, b) => a.line_no - b.line_no)
    .map(({ sku, qty, price }) => ({ sku, qty, price }));
  return { id, customer, status, lines };
}
