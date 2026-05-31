import { createCoalescingCache } from "../../lib/cache.js";

export const meCache = createCoalescingCache(5 * 60 * 1000);
