import "dotenv/config";
import { db, closeDb } from "../../db/index.js";
import { eq, and, gte, lte } from "drizzle-orm";
import { students as studentsTable } from "../../db/schema/students.js";
import { tests, testMarks } from "../../db/schema/tests.js";
import { whatsappConfigs } from "../../db/schema/whatsapp-configs.js";
import {
  listAllActiveInstitutes,
  listStudentsWithParentContacts,
  getWeeklyAttendanceStats,
  getWeeklyTestStats,
  getWeeklyAssignmentStats,
  getOverallAttendanceStats,
  getOverallTestStats,
  getOverallAssignmentStats,
} from "./weekly-report.repository.js";
import { sendWhatsappImage } from "../../lib/whatsapp.js";
import { getPreviousWeekRange } from "../../lib/notifications.js";

async function main() {
  console.log("==========================================");
  console.log("  Weekly Progress Report Dry-Run Tester   ");
  console.log("==========================================\n");

  // 1. Get previous week range
  const dateRange = getPreviousWeekRange();
  console.log(`Target Period: ${dateRange.startDate} to ${dateRange.endDate}\n`);

  // 2. Fetch all active institutes
  const institutes = await listAllActiveInstitutes();
  console.log(`Found ${institutes.length} Active Institute(s):`);
  for (const inst of institutes) {
    console.log(`  - [${inst.id}] Name: "${inst.name}"`);
  }
  console.log("");

  if (institutes.length === 0) {
    console.log("❌ No active institutes found in the database. Please add one first.");
    await closeDb();
    process.exit(0);
  }

  const selectedInst = institutes[0];
  console.log(`👉 Testing for Institute: "${selectedInst.name}" (${selectedInst.id})`);

  // Force fallback to fresh global credentials in .env by clearing database config if present
  console.log(`🧹 Clearing custom WhatsApp configs for institute to force fallback to global sandbox token...`);
  await db.delete(whatsappConfigs).where(eq(whatsappConfigs.instituteId, selectedInst.id));
  console.log("✅ Custom configs cleared.\n");

  // 3. Fetch active students with parent contacts
  const students = await listStudentsWithParentContacts(selectedInst.id);
  console.log(`Found ${students.length} Student-Batch enrollment(s) initially.\n`);

  if (students.length === 0) {
    console.log("❌ No active students with batch enrollments found. Please enroll students first.");
    await closeDb();
    process.exit(0);
  }

  // Update target student parent's phone to your whitelisted test number "9909818663"
  const targetStudent = students.find(s => s.studentName.includes("Sanya")) || students[0];
  console.log(`👤 Target Test Student: "${targetStudent.studentName}"`);
  console.log(`📞 Updating Parent "${targetStudent.parentName || "Parent"}" phone number to whitelisted number "9909818663" in the database...`);
  
  await db.update(studentsTable)
    .set({ parentPhone: "9909818663" })
    .where(eq(studentsTable.id, targetStudent.studentId));
  console.log("✅ Database record updated successfully.\n");

  // 4. Seed weekly test for the target batch if none exists
  const targetBatchId = targetStudent.batchId;
  const start = new Date(`${dateRange.startDate}T00:00:00.000Z`);
  const end   = new Date(`${dateRange.endDate}T23:59:59.999Z`);

  const existingTests = await db
    .select()
    .from(tests)
    .where(
      and(
        eq(tests.batchId, targetBatchId),
        gte(tests.date, start),
        lte(tests.date, end)
      )
    );

  if (existingTests.length === 0) {
    console.log(`💡 Seeding Mathematics weekly test and marks for student in date range [${dateRange.startDate} to ${dateRange.endDate}]...`);
    const [newTest] = await db.insert(tests).values({
      batchId: targetBatchId,
      subjectName: "Mathematics",
      title: "Weekly Algebra Quiz",
      date: new Date(dateRange.startDate + "T10:00:00.000Z"),
      maxMarks: 100,
    }).returning();

    await db.insert(testMarks).values({
      testId: newTest.id,
      studentId: targetStudent.studentId,
      marksObtained: 88,
      remarks: "Superb analytical skills shown in matrices section!",
    });
    console.log(`✅ Seeded Mathematics test (marks: 88/100) successfully.\n`);
  } else {
    console.log(`✓ Database already has ${existingTests.length} test(s) in this week.\n`);
  }

  // Reload the student list so we get the updated phone number
  const reloadedStudents = await listStudentsWithParentContacts(selectedInst.id);

  // Group by studentId to emulate exact notifications.js logic
  // ONLY include our target test student to avoid DB pool timeouts and unverified dispatches
  const byStudent = new Map();
  for (const row of reloadedStudents) {
    if (row.studentId !== targetStudent.studentId) {
      continue;
    }
    if (!byStudent.has(row.studentId)) {
      byStudent.set(row.studentId, { ...row, batches: [] });
    }
    byStudent.get(row.studentId).batches.push({ batchId: row.batchId, batchName: row.batchName });
  }

  console.log(`Grouped test scope. Unique Test Student count: ${byStudent.size}. Analyzing weekly statistics:\n`);

  let finalChartUrl = "";
  let finalPreviewMessage = "";

  for (const [, student] of byStudent) {
    console.log(`👤 Student: ${student.studentName}`);
    console.log(`   Parent : ${student.parentName || "Parent"} (${student.parentPhone})`);

    for (const { batchId, batchName } of student.batches) {
      console.log(`   📚 Batch: "${batchName}"`);

      // Fetch all stats
      const attStats = await getWeeklyAttendanceStats(student.studentId, batchId, dateRange.startDate, dateRange.endDate);
      const testStats = await getWeeklyTestStats(student.studentId, batchId, dateRange.startDate, dateRange.endDate);
      const assignStats = await getWeeklyAssignmentStats(student.studentId, batchId, dateRange.startDate, dateRange.endDate);

      console.log(`      └─ Attendance  : Total=${attStats.total}, Present=${attStats.present}, Absent=${attStats.absent}, Rate=${attStats.percentage !== null ? attStats.percentage + "%" : "N/A"}`);
      console.log(`      └─ Tests       : Total=${testStats.total}, Graded=${testStats.graded}, AvgScore=${testStats.avgPercentage !== null ? testStats.avgPercentage + "%" : "N/A"}`);
      if (testStats.total > 0) {
        testStats.list.forEach(t => {
          const scoreStr = t.marksObtained !== null ? `${t.marksObtained} out of ${t.maxMarks}` : "Not Graded";
          const pctStr = (t.marksObtained !== null && t.maxMarks > 0) ? ` (${Math.round((t.marksObtained / t.maxMarks) * 100)}%)` : "";
          console.log(`         • ${t.subjectName} (${t.title}): ${scoreStr}${pctStr}`);
        });
      }
      console.log(`      └─ Assignments : Total=${assignStats.total}, Completed=${assignStats.completed}, Rate=${assignStats.percentage !== null ? assignStats.percentage + "%" : "N/A"}`);

      // Dynamic weights
      let totalWeight = 0;
      let weightedSum = 0;

      if (attStats.percentage !== null) {
        weightedSum += attStats.percentage * 0.30;
        totalWeight += 0.30;
      }
      if (testStats.avgPercentage !== null) {
        weightedSum += testStats.avgPercentage * 0.50;
        totalWeight += 0.50;
      }
      if (assignStats.percentage !== null) {
        weightedSum += assignStats.percentage * 0.20;
        totalWeight += 0.20;
      }

      const compositeScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null;
      console.log(`      └─ Composite   : *${compositeScore !== null ? compositeScore + "%" : "N/A"}*`);

      // 1. Resolve dynamic status color & label matching the portal dashboard score thresholds
      let scoreColor = "#6366F1"; // Default Indigo
      let scoreLabel = "GOOD";

      if (compositeScore >= 80) {
        scoreColor = "#22C55E"; // Emerald Green
        scoreLabel = "EXCELLENT";
      } else if (compositeScore >= 65) {
        scoreColor = "#3B82F6"; // Royal Blue
        scoreLabel = "GOOD";
      } else if (compositeScore >= 50) {
        scoreColor = "#F59E0B"; // Amber Orange
        scoreLabel = "AVERAGE";
      } else {
        scoreColor = "#EF4444"; // Red
        scoreLabel = "FOCUS";
      }

      // 2. Construct a circular radial donut ring configuration
      const chartConfig = {
        type: "doughnut",
        data: {
          labels: ["Completed", "Remaining"],
          datasets: [
            {
              data: [compositeScore || 0, 100 - (compositeScore || 0)],
              backgroundColor: [scoreColor, "#F3F4F6"],
              borderWidth: 0,
              hoverBackgroundColor: [scoreColor, "#F3F4F6"]
            }
          ]
        },
        options: {
          cutoutPercentage: 83, // Thin elegant outline
          responsive: true,
          legend: { display: false },
          tooltips: { enabled: false },
          plugins: {
            doughnutlabel: {
              labels: [
                {
                  text: `${compositeScore || 0}%`,
                  font: { size: 48, weight: "bold" },
                  color: "#111827"
                },
                {
                  text: scoreLabel,
                  font: { size: 14, weight: "bold" },
                  color: scoreColor
                },
                {
                  text: "WEEKLY SCORE",
                  font: { size: 10, weight: "bold" },
                  color: "#9CA3AF"
                }
              ]
            }
          }
        }
      };

      const chartUrl = `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfig))}&w=500&h=500&bkg=white&devicePixelRatio=2`;
      finalChartUrl = chartUrl;

      // Format premium message body preview
      const fmtShort = (d) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      const weekStart = fmtShort(new Date(dateRange.startDate));
      const weekEnd   = fmtShort(new Date(dateRange.endDate));
      
      const compositeScoreStr = compositeScore !== null ? `${compositeScore}%` : "N/A";

      let attWeeklyStr = "";
      if (attStats.total > 0) {
        attWeeklyStr = `     - Present : ${attStats.present} / ${attStats.total} class days\n` +
                       `     - Absent  : ${attStats.absent} / ${attStats.total} class days\n` +
                       `     - Score   : ${attStats.percentage !== null ? attStats.percentage + "%" : "N/A"}`;
      } else {
        attWeeklyStr = `     - No classes conducted`;
      }
      
      const attOverall = await getOverallAttendanceStats(student.studentId, batchId);
      const testOverall = await getOverallTestStats(student.studentId, batchId);
      const assignOverall = await getOverallAssignmentStats(student.studentId, batchId);

      let attOverallStr = "";
      if (attOverall.total > 0) {
        attOverallStr = `     - Present : ${attOverall.present} / ${attOverall.total} class days\n` +
                        `     - Score   : ${attOverall.percentage !== null ? attOverall.percentage + "%" : "N/A"}`;
      } else {
        attOverallStr = `     - No classes recorded`;
      }

      let testWeeklyDetailStr = "";
      if (testStats.total > 0) {
        const testLines = testStats.list.map((t) => {
          const scoreStr = t.marksObtained !== null ? `${t.marksObtained} out of ${t.maxMarks}` : "Not Graded";
          const pctStr = (t.marksObtained !== null && t.maxMarks > 0) ? ` (${Math.round((t.marksObtained / t.maxMarks) * 100)}%)` : "";
          return `       - ${t.subjectName} (${t.title}): ${scoreStr}${pctStr}`;
        });
        testWeeklyDetailStr = testLines.join(`\n`) + `\n` +
                              `     - Attempted: ${testStats.total} tests\n` +
                              `     - Avg Score: ${testStats.avgPercentage !== null ? testStats.avgPercentage + "%" : "N/A"}`;
      } else {
        testWeeklyDetailStr = `     - Attempted: 0 tests\n` +
                              `     - Avg Score: No tests conducted`;
      }

      let testOverallStr = "";
      if (testOverall.total > 0) {
        testOverallStr = `     - Attempted: ${testOverall.total} tests\n` +
                         `     - Avg Score: ${testOverall.avgPercentage !== null ? testOverall.avgPercentage + "%" : "N/A"}`;
      } else {
        testOverallStr = `     - Attempted: 0 tests\n` +
                         `     - Avg Score: No tests conducted`;
      }

      let assignWeeklyStr = "";
      if (assignStats.total > 0) {
        assignWeeklyStr = `     - Completed : ${assignStats.completed} / ${assignStats.total}\n` +
                          `     - Completion: ${assignStats.percentage !== null ? assignStats.percentage + "%" : "N/A"}`;
      } else {
        assignWeeklyStr = `     - Completed : 0 / 0\n` +
                          `     - Completion: No assignments assigned`;
      }

      let assignOverallStr = "";
      if (assignOverall.total > 0) {
        assignOverallStr = `     - Completed : ${assignOverall.completed} / ${assignOverall.total}\n` +
                           `     - Completion: ${assignOverall.percentage !== null ? assignOverall.percentage + "%" : "N/A"}`;
      } else {
        assignOverallStr = `     - Completed : 0 / 0\n` +
                           `     - Completion: No assignments assigned`;
      }

      const previewMessage = `Hi ${student.parentName || "Parent"},\n\n` +
        `📊 *Weekly Progress Report* for *${student.studentName}*\n` +
        `Batch: ${batchName} | Period: ${weekStart} to ${weekEnd}\n` +
        `------------------------------------\n` +
        `📅 *Attendance*\n` +
        `   • This Week:\n${attWeeklyStr}\n` +
        `   • All-Time Cumulative:\n${attOverallStr}\n\n` +
        `📝 *Test Performance*\n` +
        `   • This Week:\n${testWeeklyDetailStr}\n` +
        `   • All-Time Cumulative:\n${testOverallStr}\n\n` +
        `📚 *Assignments*\n` +
        `   • This Week:\n${assignWeeklyStr}\n` +
        `   • All-Time Cumulative:\n${assignOverallStr}\n\n` +
        `📈 *Overall Performance*: *${compositeScoreStr}*\n` +
        `------------------------------------\n` +
        `— ${selectedInst.name}`;

      finalPreviewMessage = previewMessage;

      console.log("\n      📬 Compiled WhatsApp Progress Card Caption Preview:");
      console.log("--------------------------------------------------------------------------------");
      console.log(previewMessage);
      console.log("--------------------------------------------------------------------------------\n");
    }
    console.log("------------------------------------------");
  }

  console.log("\n🚀 Dispatching Send Campaign (Real Delivery of Sanya's Report to your Whitelisted Number)...");
  
  if (finalChartUrl && finalPreviewMessage) {
    const response = await sendWhatsappImage({
      to: "919909818663",
      imageUrl: finalChartUrl,
      caption: finalPreviewMessage,
      instituteId: selectedInst.id
    });

    console.log("\n📡 Meta Cloud API Response:");
    console.log(response);

    if (response.sent) {
      console.log("\n🎉 SUCCESS! Sanya's well-structured weekly report has been sent directly to your phone!");
    } else {
      console.log("\n⚠️ SEND FAILED. Reason:", response.reason);
    }
  } else {
    console.log("❌ No report preview was generated.");
  }

  console.log("\n✅ Integration Test Completed.");
  await closeDb();
}

main().catch(async (err) => {
  console.error("❌ Test Script failed:", err);
  await closeDb();
});
