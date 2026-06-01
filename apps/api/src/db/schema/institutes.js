import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";

export const institutes = pgTable("institutes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  domain: varchar("domain", { length: 255 }).unique(), // Optional custom domain
  inviteCode: varchar("invite_code", { length: 20 }).unique(),

  // ─── Pro/Max Custom Branding ─────────────────────────────────────────────────
  /** ImageKit CDN URL of the institute's custom logo */
  logoUrl:    varchar("logo_url",    { length: 1024 }),
  /** Hex color code for the institute's brand (e.g. "#3B82F6") */
  brandColor: varchar("brand_color", { length: 7   }),
  /** Short tagline shown in the dashboard header */
  tagline:    varchar("tagline",     { length: 255 }),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
