import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema/index.js";
import { env } from "../config/env.js";
import { logger } from "../middleware/logger.js";

const { Pool } = pg;

const pool = new Pool({
  // Use the validated env object — not raw process.env — for consistency.
  connectionString: env.DATABASE_URL,
  ssl: env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,

  // Pool sizing: keep per-instance connections conservative so multiple
  // Node processes can coexist within Neon's connection limit.
  max: 5,              // Maximum connections in pool
  min: 0,               // Minimum idle connections to maintain
  idleTimeoutMillis: 30_000,      // Close idle connections after 30s
  connectionTimeoutMillis: 15_000, // Neon cold starts can take >5s, increased to 15s

  allowExitOnIdle: false, // Keep pool alive in long-running services

  // statement_timeout is a PostgreSQL server-side setting — reliably prevents
  // runaway queries regardless of whether the query is run through Drizzle or raw pg.
  // NOTE: `query_timeout` (node-postgres client-side) is NOT reliable when Drizzle
  // manages the connection internally; statement_timeout is the correct mechanism.
  statement_timeout: 10_000, // 10s max per query

  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
});

pool.on("error", (err) => {
  logger.error({ err }, "[Pool] Unexpected database pool error");
});

pool.on("connect", () => {
  if (env.NODE_ENV === "development") {
    logger.info("[Pool] New database connection established");
  }
  // Warn when the pool queue grows — indicates connection pressure.
  if (pool.waitingCount > 3) {
    logger.warn(`[Pool] High waiting count: ${pool.waitingCount} — consider scaling connections`);
  }
});

export const db = drizzle(pool, { schema });

/** Optional read replica — falls back to primary when unset (P2-02). */
const readPool = env.DATABASE_READ_URL
  ? new Pool({
      connectionString: env.DATABASE_READ_URL,
      ssl: env.NODE_ENV === "production" ? { rejectUnauthorized: true } : undefined,
      max: 10,
      min: 1,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
      statement_timeout: 10_000,
      keepAlive: true,
    })
  : pool;

export const readDb = drizzle(readPool, { schema });

export async function closeDb() {
  await pool.end();
  if (readPool !== pool) await readPool.end();
}

export function getPoolStats() {
  return {
    total: pool.totalCount,
    idle: pool.idleCount,
    waiting: pool.waitingCount,
  };
}
