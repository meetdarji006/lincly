import "dotenv/config";
import { db } from "./index.js";
import { users } from "./schema/users.js";
import { students } from "./schema/students.js";
import { batchStudents, batchSubjects } from "./schema/batches.js";
import { attendance } from "./schema/attendance.js";
import { tests, testMarks } from "./schema/tests.js";
import { batchAssignments, batchAssignmentCompletions } from "./schema/batch-assignments.js";
import { fees } from "./schema/fees.js";
import { hashPassword } from "../lib/password.js";
import { eq, and } from "drizzle-orm";

const INSTITUTE_ID = "54ea2cf9-0b4b-4f50-b01e-77ffa996dce4";
const BATCH_12_ID = "018e4d5c-b3aa-4a6e-b3f1-583e0d916af1"; // Standard 12 Commerce
const BATCH_11_ID = "7603d051-32d1-4bf1-a532-e87aae8b8d98"; // Standard 11 Commerce
const OWNER_USER_ID = "cf1b5c8f-0ad5-40fa-851a-b5b242f1ee2d"; // Created by Owner

// Helper to chunk arrays for bulk operations to prevent database parameter limit issues
function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

async function main() {
  console.log("🚀 Starting Bulk Production Test Data Seeding...");
  console.log(`Institute ID: ${INSTITUTE_ID}`);

  const passwordHash = await hashPassword("Student@123");
  const now = new Date();

  // 1. Resolve batch subject details
  const subjects12 = await db.select().from(batchSubjects).where(eq(batchSubjects.batchId, BATCH_12_ID));
  const subjects11 = await db.select().from(batchSubjects).where(eq(batchSubjects.batchId, BATCH_11_ID));

  if (subjects12.length === 0 || subjects11.length === 0) {
    console.error("❌ Batch subjects not found. Make sure both 11th and 12th commerce batches have subjects assigned.");
    process.exit(1);
  }

  console.log(`Found ${subjects12.length} subjects for 12th, ${subjects11.length} subjects for 11th.`);

  // 2. Generate 120 students (70 for 12th commerce, 50 for 11th commerce)
  const studentsToCreate = [];

  // Names array to generate readable student profiles
  const firstNames = ["Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Ishaan", "Aarnav", "Krishna", "Atharv", "Ananya", "Diya", "Sanya", "Pari", "Ira", "Kiara", "Kavya", "Aadhya", "Riya", "Prisha", "Tanisha", "Nisha", "Sameer", "Raj", "Vijay", "Amit", "Rahul", "Priya", "Neha", "Payal"];
  const lastNames = ["Darji", "Patel", "Shah", "Mehta", "Sharma", "Joshi", "Panchal", "Vyas", "Trivedi", "Soni", "Gajjar", "Mistry", "Dave", "Pandya", "Raval", "Khatri", "Prajapati", "Bhatt", "Chauhan", "Solanki"];

  function getRandomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  for (let i = 1; i <= 120; i++) {
    const fName = getRandomElement(firstNames);
    const lName = getRandomElement(lastNames);
    const name = `${fName} ${lName} (${i})`;
    const email = `student${i}@lincly.com`;
    studentsToCreate.push({
      email,
      name,
      phone: `987654${String(i).padStart(4, "0")}`,
      parentName: `Parent of ${fName}`,
      parentPhone: `998877${String(i).padStart(4, "0")}`,
      standard: i <= 70 ? "12" : "11",
      address: `${100 + i}, Commercial Street, Ahmedabad`,
      batchId: i <= 70 ? BATCH_12_ID : BATCH_11_ID,
    });
  }

  console.log("Inserting User and Student accounts...");

  const studentDbIds = []; // keeps track of { studentId, batchId }

  for (const chunk of chunkArray(studentsToCreate, 20)) {
    await db.transaction(async (tx) => {
      for (const s of chunk) {
        // Insert into Users table
        const [newUser] = await tx.insert(users).values({
          instituteId: INSTITUTE_ID,
          email: s.email,
          passwordHash,
          name: s.name,
          role: "student",
          isVerified: true,
        }).returning({ id: users.id });

        // Insert into Students table
        const [newStudent] = await tx.insert(students).values({
          instituteId: INSTITUTE_ID,
          userId: newUser.id,
          phone: s.phone,
          parentName: s.parentName,
          parentPhone: s.parentPhone,
          standard: s.standard,
          address: s.address,
          isActive: true,
        }).returning({ id: students.id });

        // Associate with Batch
        await tx.insert(batchStudents).values({
          batchId: s.batchId,
          studentId: newStudent.id,
        });

        studentDbIds.push({
          studentId: newStudent.id,
          batchId: s.batchId,
        });
      }
    });
  }

  console.log(`✓ Inserted and enrolled ${studentDbIds.length} students successfully.`);

  // 3. Generate 30 days of attendance for every student
  console.log("Generating 30 days of attendance records...");
  const attendanceRecords = [];
  const startDay = new Date();
  startDay.setDate(startDay.getDate() - 40);

  // Filter out weekends for school attendance
  const workDays = [];
  while (workDays.length < 30) {
    const dayOfWeek = startDay.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Skip Sat/Sun
      workDays.push(new Date(startDay));
    }
    startDay.setDate(startDay.getDate() + 1);
  }

  for (const s of studentDbIds) {
    for (const date of workDays) {
      // 88% Present, 8% Late, 4% Absent rate
      const rand = Math.random();
      let status = "PRESENT";
      if (rand > 0.96) {
        status = "ABSENT";
      } else if (rand > 0.88) {
        status = "LATE";
      }

      attendanceRecords.push({
        instituteId: INSTITUTE_ID,
        batchId: s.batchId,
        studentId: s.studentId,
        date: date.toISOString().split("T")[0],
        status,
      });
    }
  }

  console.log(`Inserting ${attendanceRecords.length} attendance rows in chunks...`);
  for (const chunk of chunkArray(attendanceRecords, 1000)) {
    await db.insert(attendance).values(chunk).onConflictDoNothing();
  }
  console.log("✓ Attendance seeded.");

  // 4. Create Tests and Test Marks
  console.log("Seeding Tests and Marks...");
  const testList = [];
  const testMarksToInsert = [];

  // Standard 12 tests
  for (const subject of subjects12) {
    for (let testNum = 1; testNum <= 3; testNum++) {
      const testDate = new Date();
      testDate.setDate(testDate.getDate() - (testNum * 10));

      const [newTest] = await db.insert(tests).values({
        batchId: BATCH_12_ID,
        subjectName: subject.subjectName,
        title: `${subject.subjectName} Test #${testNum}`,
        date: testDate,
        maxMarks: 50,
      }).returning({ id: tests.id });

      testList.push({ id: newTest.id, batchId: BATCH_12_ID });
    }
  }

  // Standard 11 tests
  for (const subject of subjects11) {
    for (let testNum = 1; testNum <= 3; testNum++) {
      const testDate = new Date();
      testDate.setDate(testDate.getDate() - (testNum * 10));

      const [newTest] = await db.insert(tests).values({
        batchId: BATCH_11_ID,
        subjectName: subject.subjectName,
        title: `${subject.subjectName} Assessment #${testNum}`,
        date: testDate,
        maxMarks: 50,
      }).returning({ id: tests.id });

      testList.push({ id: newTest.id, batchId: BATCH_11_ID });
    }
  }

  // Seeding test marks
  for (const s of studentDbIds) {
    const studentTests = testList.filter(t => t.batchId === s.batchId);
    for (const test of studentTests) {
      // Bell curve marks between 20 and 50
      const marksObtained = Math.min(50, Math.max(10, Math.floor(35 + (Math.random() - 0.5) * 25)));
      testMarksToInsert.push({
        testId: test.id,
        studentId: s.studentId,
        marksObtained,
        remarks: marksObtained >= 40 ? "Excellent work!" : marksObtained >= 25 ? "Good progress." : "Needs improvement.",
      });
    }
  }

  console.log(`Inserting ${testMarksToInsert.length} test marks...`);
  for (const chunk of chunkArray(testMarksToInsert, 1000)) {
    await db.insert(testMarks).values(chunk).onConflictDoNothing();
  }
  console.log("✓ Tests and marks seeded.");

  // 5. Create Assignments and Assignment Completions
  console.log("Seeding Batch Assignments and Completions...");
  const assignmentList = [];
  const assignmentCompletionsToInsert = [];

  // Create assignments for Standard 12
  for (const subject of subjects12) {
    for (let assignNum = 1; assignNum <= 5; assignNum++) {
      const dueDateStr = new Date();
      dueDateStr.setDate(dueDateStr.getDate() + (assignNum * 2) - 5);

      const [newAssign] = await db.insert(batchAssignments).values({
        instituteId: INSTITUTE_ID,
        batchId: BATCH_12_ID,
        batchSubjectId: subject.id,
        title: `${subject.subjectName} Practice Assignment #${assignNum}`,
        description: `Complete all questions in chapter ${assignNum} and upload detailed steps.`,
        dueDate: dueDateStr.toISOString().split("T")[0],
        createdByUserId: OWNER_USER_ID,
      }).returning({ id: batchAssignments.id });

      assignmentList.push({ id: newAssign.id, batchId: BATCH_12_ID });
    }
  }

  // Create assignments for Standard 11
  for (const subject of subjects11) {
    for (let assignNum = 1; assignNum <= 4; assignNum++) {
      const dueDateStr = new Date();
      dueDateStr.setDate(dueDateStr.getDate() + (assignNum * 2) - 5);

      const [newAssign] = await db.insert(batchAssignments).values({
        instituteId: INSTITUTE_ID,
        batchId: BATCH_11_ID,
        batchSubjectId: subject.id,
        title: `${subject.subjectName} Exercise Set #${assignNum}`,
        description: `Read lesson ${assignNum} materials and answer questions 1 to 10.`,
        dueDate: dueDateStr.toISOString().split("T")[0],
        createdByUserId: OWNER_USER_ID,
      }).returning({ id: batchAssignments.id });

      assignmentList.push({ id: newAssign.id, batchId: BATCH_11_ID });
    }
  }

  // Create completions (92% completion rate for passed dues, lower for future dues)
  for (const s of studentDbIds) {
    const studentAssignments = assignmentList.filter(a => a.batchId === s.batchId);
    for (const assign of studentAssignments) {
      const isDone = Math.random() < 0.88;
      assignmentCompletionsToInsert.push({
        assignmentId: assign.id,
        studentId: s.studentId,
        isDone,
      });
    }
  }

  console.log(`Inserting ${assignmentCompletionsToInsert.length} assignment completions...`);
  for (const chunk of chunkArray(assignmentCompletionsToInsert, 1000)) {
    await db.insert(batchAssignmentCompletions).values(chunk).onConflictDoNothing();
  }
  console.log("✓ Assignments seeded.");

  // 6. Create Fee ledgers for April, May, and June 2026
  console.log("Seeding fees billing details...");
  const feesToInsert = [];
  const periods = ["2026-04", "2026-05", "2026-06"];

  for (const s of studentDbIds) {
    const baseFee = s.batchId === BATCH_12_ID ? 450000 : 380000; // 12th fee: 4500, 11th fee: 3800 (stored in paise / cents)
    for (const period of periods) {
      // April: 100% paid, May: 80% paid, June: 10% paid, 10% partial
      const rand = Math.random();
      let status = "unpaid";
      let paidAmount = 0;

      if (period === "2026-04") {
        status = "paid";
        paidAmount = baseFee;
      } else if (period === "2026-05") {
        if (rand > 0.15) {
          status = "paid";
          paidAmount = baseFee;
        } else if (rand > 0.05) {
          status = "partial";
          paidAmount = Math.floor(baseFee / 2);
        }
      } else if (period === "2026-06") {
        if (rand > 0.85) {
          status = "paid";
          paidAmount = baseFee;
        } else if (rand > 0.70) {
          status = "partial";
          paidAmount = Math.floor(baseFee / 2);
        }
      }

      feesToInsert.push({
        instituteId: INSTITUTE_ID,
        batchId: s.batchId,
        studentId: s.studentId,
        feePeriod: period,
        amount: baseFee,
        paidAmount,
        status,
        dueDate: `${period}-15`,
      });
    }
  }

  console.log(`Inserting ${feesToInsert.length} fee rows...`);
  for (const chunk of chunkArray(feesToInsert, 1000)) {
    await db.insert(fees).values(chunk).onConflictDoNothing();
  }

  console.log("\n🎉 Seeding Completed Successfully!");
  console.log(`- Created Users & Students: 120`);
  console.log(`- Created Attendance Records: ${attendanceRecords.length}`);
  console.log(`- Created Test Records: ${testList.length}`);
  console.log(`- Created Test Marks: ${testMarksToInsert.length}`);
  console.log(`- Created Assignments: ${assignmentList.length}`);
  console.log(`- Created Assignment Completions: ${assignmentCompletionsToInsert.length}`);
  console.log(`- Created Fee Invoices: ${feesToInsert.length}`);

  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seeding failed with error:", err);
  process.exit(1);
});
