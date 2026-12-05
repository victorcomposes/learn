function assertEqual(actual, expected, what) {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

// A fake cache with a fake clock. Entries expire after their TTL.
function fakeCache(clock = { now: 0 }) {
  const entries = new Map();
  const cache = {
    gets: 0,
    sets: [],
    get(key) {
      cache.gets++;
      const e = entries.get(key);
      if (!e || clock.now >= e.expiresAt) return undefined;
      return e.value;
    },
    set(key, value, ttlSeconds) {
      cache.sets.push({ key, value, ttlSeconds });
      entries.set(key, { value, expiresAt: clock.now + ttlSeconds * 1000 });
    },
  };
  return cache;
}

function countingLoader(rows) {
  const loader = async (key) => {
    loader.calls.push(key);
    return rows[key];
  };
  loader.calls = [];
  return loader;
}

export const tests = [
  {
    name: 'A miss calls the loader and returns its value',
    run: async (m) => {
      const cache = fakeCache();
      const load = countingLoader({ 'product:42': { name: 'Lamp' } });
      const value = await m.getOrLoad('product:42', cache, load);
      assertEqual(value && value.name, 'Lamp', 'value returned on a miss');
      assertEqual(load.calls.length, 1, 'loader calls on a miss');
    },
  },
  {
    name: 'A miss fills the cache with the loaded value for 60 s',
    run: async (m) => {
      const cache = fakeCache();
      const load = countingLoader({ 'product:42': 'row 42' });
      await m.getOrLoad('product:42', cache, load);
      assertEqual(cache.sets.length, 1, 'cache.set calls after one miss');
      assertEqual(cache.sets[0].key, 'product:42', 'key passed to cache.set');
      assertEqual(cache.sets[0].value, 'row 42', 'value passed to cache.set');
      assertEqual(cache.sets[0].ttlSeconds, 60, 'default TTL passed to cache.set');
    },
  },
  {
    name: 'A hit returns the cached value and skips the loader',
    run: async (m) => {
      const cache = fakeCache();
      cache.set('product:42', 'cached row', 60);
      cache.sets.length = 0;
      const load = countingLoader({ 'product:42': 'db row' });
      const value = await m.getOrLoad('product:42', cache, load);
      assertEqual(value, 'cached row', 'value returned on a hit');
      assertEqual(load.calls.length, 0, 'loader calls on a hit');
      assertEqual(cache.sets.length, 0, 'cache.set calls on a hit');
    },
  },
  {
    name: 'Two reads of one key run the loader once',
    run: async (m) => {
      const cache = fakeCache();
      const load = countingLoader({ 'product:42': 'row 42' });
      const first = await m.getOrLoad('product:42', cache, load);
      const second = await m.getOrLoad('product:42', cache, load);
      assertEqual(second, first, 'second read returns the same value');
      assertEqual(load.calls.length, 1, 'loader calls for a miss then a hit');
    },
  },
  {
    name: 'A cached falsy value such as 0 is still a hit',
    run: async (m) => {
      const cache = fakeCache();
      cache.set('stock:42', 0, 60);
      const load = countingLoader({ 'stock:42': 99 });
      const value = await m.getOrLoad('stock:42', cache, load);
      assertEqual(value, 0, 'value returned for a cached 0');
      assertEqual(load.calls.length, 0, 'loader calls when 0 is cached');
    },
  },
  {
    name: 'After the TTL ends, the next read is a miss again',
    run: async (m) => {
      const clock = { now: 0 };
      const cache = fakeCache(clock);
      const load = countingLoader({ 'product:42': 'row 42' });
      await m.getOrLoad('product:42', cache, load, 60);
      clock.now = 59_000;
      await m.getOrLoad('product:42', cache, load, 60);
      assertEqual(load.calls.length, 1, 'loader calls at 59 s');
      clock.now = 61_000;
      await m.getOrLoad('product:42', cache, load, 60);
      assertEqual(load.calls.length, 2, 'loader calls at 61 s');
    },
  },
];
