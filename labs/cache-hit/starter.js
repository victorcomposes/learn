/**
 * Cache-aside read: answer from the cache on a hit, load from the database on a miss.
 *
 * - Call `cache.get(key)` first. It resolves to `undefined` on a miss.
 * - On a hit, return the cached value and do not call `loadFromDb`.
 * - On a miss, call `loadFromDb(key)` once, store the result with
 *   `cache.set(key, value, ttlSeconds)`, then return it.
 *
 * @param {string} key
 * @param {{ get(key: string): Promise<any> | any, set(key: string, value: any, ttlSeconds: number): Promise<void> | void }} cache
 * @param {(key: string) => Promise<any>} loadFromDb
 * @param {number} [ttlSeconds=60]
 * @returns {Promise<any>}
 */
export async function getOrLoad(key, cache, loadFromDb, ttlSeconds = 60) {
  throw new Error('Not implemented');
}
