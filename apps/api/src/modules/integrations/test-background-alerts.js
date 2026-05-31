import "dotenv/config";
import { db, closeDb } from "../../db/index.js";
import { eq, and } from "drizzle-orm";
import { students as studentsTable } from "../../db/schema/students.js";
import { listStudentsWithParentContacts } from "./weekly-report.repository.js";
import { notifyAbsentee, notifyTestMarks } from "../../lib/notifications.js";
import { tests } from "../../db/schema/tests.js";

async function main() {
  console.log("==========================================");
  console.log(" Real-Time Background WhatsApp Alerts Test ");
  console.log("==========================================\n");

  const instituteId = "54ea2cf9-0b4b-4f50-b01e-77ffa996dce4";
  
  // 1. Fetch target student Sanya Mistry
  const studentRows = await listStudentsWithParentContacts(instituteId);
  const targetStudent = studentRows.find(s => s.studentName.includes("Sanya")) || studentRows[0];

  if (!targetStudent) {
    console.log("❌ No students found in database.");
    await closeDb();
    return;
  }

  console.log(`👤 Test Student: "${targetStudent.studentName}"`);
  console.log(`📞 Target Phone : "${targetStudent.parentPhone}" (Parent: ${targetStudent.parentName})\n`);

  // 2. Test Real-Time Absentee Notification (Simulated Attendance Save)
  console.log("📅 1. Triggering Simulated Background Absentee Notification...");
  
  const simulatedAttendanceRecords = [
    { studentId: targetStudent.studentId, status: "ABSENT" }
  ];

  await notifyAbsentee({
    instituteId,
    batchId: targetStudent.batchId,
    date: new Date().toISOString().split("T")[0],
    records: simulatedAttendanceRecords
  });

  console.log("✓ Absentee alert task launched and finished (Check your phone!)\n");

  // 3. Test Real-Time Test Marks Notification (Simulated Marks Save)
  console.log("📝 2. Triggering Simulated Background Test Marks Notification...");

  // Let's find any test in their batch to map
  const [targetTest] = await db
    .select()
    .from(tests)
    .where(eq(tests.batchId, targetStudent.batchId))
    .limit(1);

  if (!targetTest) {
    console.log("⚠️ No tests found in database for this batch. Seeding a quick test first.");
    await closeDb();
    return;
  }

  const simulatedMarks = [
    {
      studentId: targetStudent.studentId,
      marksObtained: 22,
      remarks: "Fantastic grasp of calculus formulas!"
    }
  ];

  await notifyTestMarks({
    instituteId,
    batchId: targetStudent.batchId,
    testId: targetTest.id,
    marks: simulatedMarks
  });

  console.log("✓ Test score alert task launched and finished (Check your phone!)\n");

  console.log("🎉 Real-Time Background Notifications Test Complete.");
  await closeDb();
}

main().catch(async (err) => {
  console.error("❌ Test failed:", err);
  await closeDb();
});
