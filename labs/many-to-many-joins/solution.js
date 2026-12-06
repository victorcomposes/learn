/**
 * Application-side join: attach each line's supplier, with one fetch for all suppliers.
 *
 * @param {Array<{ id: number, lines: Array<{ sku: string, supplierId: string }> }>} orders
 * @param {(ids: string[]) => Promise<Array<{ id: string, name: string, phone: string }>>} fetchSuppliersByIds
 * @returns {Promise<Array<{ id: number, lines: Array<{ sku: string, supplierId: string, supplier: object | null }> }>>}
 */
export async function attachSuppliers(orders, fetchSuppliersByIds) {
  // A Set keeps first-seen order and drops repeats, so each id is fetched once.
  const ids = new Set();
  for (const order of orders) {
    for (const line of order.lines) ids.add(line.supplierId);
  }
  const suppliers = ids.size === 0 ? [] : await fetchSuppliersByIds([...ids]);
  const byId = new Map(suppliers.map((s) => [s.id, s]));
  return orders.map((order) => ({
    ...order,
    lines: order.lines.map((line) => ({ ...line, supplier: byId.get(line.supplierId) ?? null })),
  }));
}
