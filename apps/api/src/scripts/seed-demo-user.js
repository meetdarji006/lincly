import "dotenv/config";
import { db, closeDb } from "../db/index.js";
import { users } from "../db/schema/users.js";
import { hashPassword } from "../lib/password.js";
import { eq } from "drizzle-orm";

async function main() {
  console.log("🌱 Seeding demo test user for Razorpay Review...");
  
  const email = "razorpay-test@lincly.app";
  const password = "LinclyTest2026!";
  const name = "Razorpay Test User";
  
  const passwordHash = await hashPassword(password);
  
  // Clean up any existing user with this email
  await db.delete(users).where(eq(users.email, email));
  
  // Insert the verified test owner user
  const [createdUser] = await db.insert(users).values({
    email,
    passwordHash,
    name,
    role: "owner",
    isActive: true,
    isVerified: true,
  }).returning();
  
  console.log(`✅ Demo test user created successfully!`);
  console.log(`   Email: ${createdUser.email}`);
  console.log(`   Password: ${password}`);
  console.log(`   Role: ${createdUser.role}`);
  console.log(`   Verified: ${createdUser.isVerified}`);
}

main()
  .catch((err) => {
    console.error("❌ Seeding demo user failed:", err);
  })
  .finally(async () => {
    await closeDb();
    process.exit(0);
  });
