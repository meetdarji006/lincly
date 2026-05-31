import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import { db, closeDb } from "./index.js";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("=== Starting Database Setup ===");

  // Step 1: Run Drizzle Schema Migrations
  console.log("\n1. Running Drizzle Kit schema migrations...");
  try {
    const drizzleFolder = path.resolve(__dirname, "../../drizzle");
    console.log(`Using migrations folder: ${drizzleFolder}`);
    await migrate(db, { migrationsFolder: drizzleFolder });
    console.log("Drizzle migrations completed successfully.");
  } catch (error) {
    console.error("Drizzle migrations failed:", error);
    process.exit(1);
  }

  // Step 2: Apply Custom Performance Indexes and Materialized Views
  console.log("\n2. Applying performance indexes and custom migrations...");
  try {
    const migrationsDir = path.resolve(__dirname, "./migrations");
    const files = await fs.readdir(migrationsDir);
    
    // Sort files alphabetically to preserve dependency order
    const sqlFiles = files
      .filter((file) => file.endsWith(".sql"))
      .sort((a, b) => a.localeCompare(b));

    console.log(`Found ${sqlFiles.length} custom SQL migration files.`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS _custom_sql_migrations (
        filename   text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    for (const file of sqlFiles) {
      const already = await db.execute(sql`
        SELECT 1 FROM _custom_sql_migrations WHERE filename = ${file} LIMIT 1
      `);
      if (already.rows?.length > 0) {
        console.log(`Skipping ${file} (already applied).`);
        continue;
      }

      const filePath = path.join(migrationsDir, file);
      console.log(`Executing ${file}...`);
      const sqlContent = await fs.readFile(filePath, "utf-8");

      await db.execute(sql.raw(sqlContent));
      await db.execute(sql`
        INSERT INTO _custom_sql_migrations (filename) VALUES (${file})
      `);
      console.log(`Successfully completed ${file}`);
    }
  } catch (error) {
    console.error("Custom SQL migrations failed:", error);
    process.exit(1);
  }

  // Step 3: Seed initial plans
  console.log("\n3. Seeding subscription plans...");
  try {
    execSync("node src/db/seed-plans.js", { stdio: "inherit", cwd: path.resolve(__dirname, "../../") });
  } catch (error) {
    console.error("Failed to seed plans:", error);
    process.exit(1);
  }

  console.log("\n=== Database Setup Completed Successfully ===");
}

main()
  .catch((err) => {
    console.error("Database setup failed with unhandled error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
