/**
 * Application-side join: attach each line's supplier, with one fetch for all suppliers.
 *
 * - `orders`: `[{ id, lines: [{ sku, supplierId }] }]`.
 * - Collect the distinct `supplierId` values in first-seen order (orders first, then lines).
 * - Call `fetchSuppliersByIds(ids)` exactly once with that array. If there are no ids, do not call it.
 *   It resolves to suppliers `{ id, name, phone }` in any order. Missing ids are absent.
 * - Resolve to a new array of orders with the same fields, each line `{ ...line, supplier }`,
 *   where `supplier` is the matching supplier or `null`.
 * - Do not change `orders`. If the fetch throws, let the error propagate.
 *
 * @param {Array<{ id: number, lines: Array<{ sku: string, supplierId: string }> }>} orders
 * @param {(ids: string[]) => Promise<Array<{ id: string, name: string, phone: string }>>} fetchSuppliersByIds
 * @returns {Promise<Array<{ id: number, lines: Array<{ sku: string, supplierId: string, supplier: object | null }> }>>}
 */
export async function attachSuppliers(orders, fetchSuppliersByIds) {
  throw new Error('Not implemented');
}
