import { pgTable, uuid, varchar, text, timestamp } from "drizzle-orm/pg-core";
import { institutes } from "./institutes.js";

/**
 * Stores custom Meta/WhatsApp Business credentials per institute.
 * 1-to-1 with institutes (unique institute_id).
 * Pro/Max plan owners connect their own WABA via Embedded Signup.
 */
export const whatsappConfigs = pgTable("whatsapp_configs", {
  id: uuid("id").primaryKey().defaultRandom(),

  instituteId: uuid("institute_id")
    .references(() => institutes.id, { onDelete: "cascade" })
    .notNull()
    .unique(), // 1-to-1 relationship

  // WhatsApp Business credentials obtained via Meta Embedded Signup
  whatsappPhoneId:      varchar("whatsapp_phone_id",      { length: 255 }).notNull(),
  whatsappAccessToken:  text("whatsapp_access_token").notNull(),
  whatsappBusinessId:   varchar("whatsapp_business_id",   { length: 255 }).notNull(),

  // Masked display number (e.g. "+91 98765 ****") — stored for UI display only
  displayPhoneNumber:   varchar("display_phone_number",   { length: 50 }),

  // Set when Meta returns error code 190 (token expired/revoked) — prompts owner to reconnect
  tokenExpiredAt: timestamp("token_expired_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
