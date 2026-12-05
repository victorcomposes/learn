/**
 * Cache-aside read: answer from the cache on a hit, load from the database on a miss.
 *
 * @param {string} key
 * @param {{ get(key: string): Promise<any> | any, set(key: string, value: any, ttlSeconds: number): Promise<void> | void }} cache
 * @param {(key: string) => Promise<any>} loadFromDb
 * @param {number} [ttlSeconds=60]
 * @returns {Promise<any>}
 */
export async function getOrLoad(key, cache, loadFromDb, ttlSeconds = 60) {
  const cached = await cache.get(key);
  // Compare with undefined: a cached 0, '' or null is still a hit.
  if (cached !== undefined) return cached;

  const value = await loadFromDb(key);
  await cache.set(key, value, ttlSeconds);
  return value;
}
