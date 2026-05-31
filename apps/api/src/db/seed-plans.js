import "dotenv/config";
import { db } from "./index.js";
import { plans } from "./schema/plans.js";
import { sql } from "drizzle-orm";

/**
 * Features listed here are the ACTUAL features of the Lincly app:
 *  - Students, Teachers, Batches
 *  - Attendance tracking
 *  - Tests & marks
 *  - Assignments
 *  - Study materials
 *  - Fee tracking
 *  - Dashboard analytics
 *  - Leaderboard
 */
const PLANS = [
  {
    name:         "free",
    displayName:  "Free",
    priceInPaise: 0,
    maxStudents:  30,
    maxTeachers:  1,
    maxBatches:   2,
    sortOrder:    1,
    features:     [
      "Up to 30 students",
      "1 teacher account",
      "2 batches",
      "Attendance tracking",
      "Basic fee tracking",
    ],
  },
  {
    name:         "base",
    displayName:  "Base",
    priceInPaise: 49900,
    maxStudents:  150,
    maxTeachers:  5,
    maxBatches:   10,
    sortOrder:    2,
    features:     [
      "Up to 150 students",
      "5 teacher accounts",
      "10 batches",
      "Attendance tracking",
      "Fee tracking",
      "Tests & marks",
    ],
  },
  {
    name:         "starter",
    displayName:  "Starter",
    priceInPaise: 99900,
    maxStudents:  500,
    maxTeachers:  15,
    maxBatches:   25,
    sortOrder:    3,
    features:     [
      "Up to 500 students",
      "15 teacher accounts",
      "25 batches",
      "Everything in Base",
      "Assignments",
      "Study materials",
    ],
  },
  {
    name:         "pro",
    displayName:  "Pro",
    priceInPaise: 249900,
    maxStudents:  2000,
    maxTeachers:  -1,
    maxBatches:   -1,
    sortOrder:    4,
    features:     [
      "Up to 2,000 students",
      "Unlimited teachers",
      "Unlimited batches",
      "Everything in Starter",
      "Batch performance analytics",
      "Student leaderboard",
    ],
  },
  {
    name:         "max",
    displayName:  "Max",
    priceInPaise: 499900,
    maxStudents:  -1,
    maxTeachers:  -1,
    maxBatches:   -1,
    sortOrder:    5,
    features:     [
      "Unlimited students",
      "Unlimited teachers",
      "Unlimited batches",
      "Everything in Pro",
      "Priority support",
    ],
  },
];

async function seedPlans() {
  console.log("🌱 Seeding plans...");

  for (const plan of PLANS) {
    await db
      .insert(plans)
      .values(plan)
      .onConflictDoUpdate({
        target: plans.name,
        set: {
          displayName:  sql`EXCLUDED.display_name`,
          priceInPaise: sql`EXCLUDED.price_in_paise`,
          maxStudents:  sql`EXCLUDED.max_students`,
          maxTeachers:  sql`EXCLUDED.max_teachers`,
          maxBatches:   sql`EXCLUDED.max_batches`,
          features:     sql`EXCLUDED.features`,
          sortOrder:    sql`EXCLUDED.sort_order`,
          isActive:     sql`EXCLUDED.is_active`,
        },
      });
    console.log(`  ✅ ${plan.displayName} (${plan.name})`);
  }

  console.log("✅ Plans seeded successfully.");
  process.exit(0);
}

seedPlans().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
