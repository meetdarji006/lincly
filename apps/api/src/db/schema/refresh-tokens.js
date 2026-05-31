import { pgTable, uuid, text, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core"
import { users } from "./users.js"

export const refreshTokens = pgTable("refresh_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(), // sha256 hash of the token
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // CRITICAL: every refresh request does WHERE token_hash = ? (validate + revoke)
  // Without this, Postgres seq-scans the entire table on every request → 6s latency
  uniqueIndex("uq_refresh_tokens_hash").on(table.tokenHash),
  // Needed by revokeAllUserTokens (logout all sessions)
  index("idx_refresh_tokens_user_id").on(table.userId),
])
