/**
 * Creates a local in-memory TTL cache with:
 *  - Request coalescing (thundering-herd / stampede prevention)
 *  - Stale-while-revalidate support
 *
 * @param {number} ttlMs      - Time-to-live in milliseconds for each entry.
 * @param {number} maxSize    - Maximum number of local entries before oldest is evicted.
 */
export function createCoalescingCache(ttlMs, maxSize = 2000) {
  const store = new Map();      // L1 Local Cache (holds { data, expiresAt })
  const inflight = new Map();   // Local Request Coalescing (holds Promises)

  function evictIfNeeded() {
    if (store.size >= maxSize) {
      // Maps iterate in insertion order — delete the oldest entry.
      const oldestKey = store.keys().next().value;
      store.delete(oldestKey);
    }
  }

  return {
    async getOrBuild(key, builder) {
      // 1. Check local Cache first for high-performance hit
      const cached = store.get(key);
      if (cached && Date.now() < cached.expiresAt) {
        return cached.data;
      }

      // 2. Check local inflight registry to prevent thundering herd
      if (inflight.has(key)) {
        return inflight.get(key);
      }

      // 3. Initiate the async lookup flow
      const promise = (async () => {
        // Cache Miss — build fresh data
        const data = await builder();

        // Write to local store
        evictIfNeeded();
        store.set(key, { data, expiresAt: Date.now() + ttlMs });

        return data;
      })();

      inflight.set(key, promise);

      try {
        return await promise;
      } finally {
        inflight.delete(key);
      }
    },

    getSync(key) {
      const cached = store.get(key);
      if (cached && Date.now() < cached.expiresAt) return cached.data;
      return undefined;
    },

    // Returns local stale data if present — supporting SWR
    getStale(key) {
      return store.get(key)?.data;
    },

    isExpired(key) {
      const cached = store.get(key);
      return cached ? Date.now() >= cached.expiresAt : true;
    },

    set(key, data, ttlOverrideMs) {
      evictIfNeeded();
      store.set(key, { data, expiresAt: Date.now() + (ttlOverrideMs ?? ttlMs) });
    },

    invalidate(key) {
      store.delete(key);
      inflight.delete(key);
    },

    invalidatePrefix(prefix) {
      for (const key of store.keys()) {
        if (key.startsWith(prefix)) store.delete(key);
      }
      for (const key of inflight.keys()) {
        if (key.startsWith(prefix)) inflight.delete(key);
      }
    },

    /** Returns the current number of cached entries. */
    size() {
      return store.size;
    },
  };
}
