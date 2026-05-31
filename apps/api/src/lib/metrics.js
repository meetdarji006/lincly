import { getPoolStats } from "../db/index.js";

/** P2-04: lightweight Prometheus-style metrics without extra dependencies. */
export function collectMetrics() {
  const mem = process.memoryUsage();
  const pool = getPoolStats();
  const lines = [
    "# HELP nodejs_heap_used_bytes Process heap used",
    "# TYPE nodejs_heap_used_bytes gauge",
    `nodejs_heap_used_bytes ${mem.heapUsed}`,
    "# HELP nodejs_rss_bytes Resident set size",
    "# TYPE nodejs_rss_bytes gauge",
    `nodejs_rss_bytes ${mem.rss}`,
    "# HELP pg_pool_waiting DB pool waiting connections",
    "# TYPE pg_pool_waiting gauge",
    `pg_pool_waiting ${pool.waiting}`,
    "# HELP pg_pool_total DB pool total connections",
    "# TYPE pg_pool_total gauge",
    `pg_pool_total ${pool.total}`,
  ];
  return lines.join("\n") + "\n";
}
