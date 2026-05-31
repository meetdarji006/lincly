import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";
import { batches } from "./batches.js";
import { institutes } from "./institutes.js";
import { users } from "./users.js";

export const batchMaterials = pgTable("batch_materials", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id")
    .notNull()
    .references(() => batches.id, { onDelete: "cascade" }),
  instituteId: uuid("institute_id")
    .notNull()
    .references(() => institutes.id, { onDelete: "cascade" }),
  uploadedByUserId: uuid("uploaded_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "set null" }),
  title: varchar("title", { length: 255 }).notNull(),
  fileType: varchar("file_type", { length: 10 }).notNull(), // 'pdf' | 'image'
  fileUrl: varchar("file_url", { length: 1000 }).notNull(),
  publicId: varchar("public_id", { length: 500 }).notNull(), // Cloudinary public_id for deletion
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
