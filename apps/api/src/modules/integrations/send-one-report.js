import "dotenv/config";
import { db, closeDb } from "../../db/index.js";
import {
  listStudentsWithParentContacts,
  getWeeklyAttendanceStats,
  getWeeklyTestStats,
  getWeeklyAssignmentStats,
} from "./weekly-report.repository.js";
import { sendWhatsappTemplate } from "../../lib/whatsapp.js";
import { getPreviousWeekRange } from "../../lib/notifications.js";

function fmtShort(d) {
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function buildBodyComponents(params) {
  return [
    {
      type: "body",
      parameters: params.map((text) => ({ type: "text", text: String(text ?? "") })),
    },
  ];
}

async function main() {
  console.log("==========================================");
  console.log("    Single WhatsApp Progress Report      ");
  console.log("==========================================\n");

  const dateRange = getPreviousWeekRange();
  const weekStart = fmtShort(new Date(dateRange.startDate));
  const weekEnd   = fmtShort(new Date(dateRange.endDate));

  // 1. Fetch Sanya Pandya's enrollment
  const studentRows = await listStudentsWithParentContacts("54ea2cf9-0b4b-4f50-b01e-77ffa996dce4");
  
  // Find Sanya Pandya or fallback to the first student
  const targetStudent = studentRows.find(s => s.studentName.includes("Sanya")) || studentRows[0];

  if (!targetStudent) {
    console.log("❌ No students found in database to test with.");
    await closeDb();
    return;
  }

  console.log(`👤 Found Database Record: "${targetStudent.studentName}"`);
  console.log(`📚 Batch: "${targetStudent.batchName}"`);
  console.log(`🎯 Overriding recipient parent phone number to your whitelisted number: "919909818663"`);

  // 2. Fetch stats
  const attStats = await getWeeklyAttendanceStats(targetStudent.studentId, targetStudent.batchId, dateRange.startDate, dateRange.endDate);
  const testStats = await getWeeklyTestStats(targetStudent.studentId, targetStudent.batchId, dateRange.startDate, dateRange.endDate);
  const assignStats = await getWeeklyAssignmentStats(targetStudent.studentId, targetStudent.batchId, dateRange.startDate, dateRange.endDate);

  // Calculate dynamic composite score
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

  const attPercentageStr = attStats.percentage !== null ? `${attStats.percentage}%` : "No classes recorded";
  const testPercentageStr = testStats.avgPercentage !== null ? `${testStats.avgPercentage}%` : "No tests conducted";
  const assignPercentageStr = assignStats.percentage !== null ? `${assignStats.percentage}%` : "No assignments assigned";
  const compositeScoreStr = compositeScore !== null ? `${compositeScore}%` : "N/A";

  const templateParams = [
    "Parent of " + targetStudent.studentName.split(" ")[0], // {{1}} parent name
    targetStudent.studentName,                              // {{2}} student name
    targetStudent.batchName,                                // {{3}} batch name
    weekStart,                                              // {{4}} start date
    weekEnd,                                                // {{5}} end date
    String(attStats.present),                               // {{6}} present
    String(attStats.absent),                                // {{7}} absent
    String(attStats.total),                                 // {{8}} total
    attPercentageStr,                                       // {{9}} att percentage
    String(testStats.total),                                // {{10}} tests count
    testPercentageStr,                                      // {{11}} tests avg
    String(assignStats.completed),                          // {{12}} assignments completed
    String(assignStats.total),                              // {{13}} assignments total
    assignPercentageStr,                                    // {{14}} assignment percentage
    compositeScoreStr,                                      // {{15}} composite score
    "Meet Institute"                                        // {{16}} branding
  ];

  console.log("\n📬 Parameter payload to send:");
  templateParams.forEach((val, idx) => {
    console.log(`   {{${idx + 1}}}: ${JSON.stringify(val)}`);
  });

  console.log("\n🚀 Dispatching message to Meta Cloud API...");

  const response = await sendWhatsappTemplate({
    to: "919909818663", // Your whitelisted recipient number
    templateName: "weekly_student_progress_report",
    languageCode: "en_US",
    components: buildBodyComponents(templateParams),
    instituteId: "54ea2cf9-0b4b-4f50-b01e-77ffa996dce4"
  });

  console.log("\n📡 Meta API Server Response:");
  console.log(response);

  if (response.sent) {
    console.log("\n🎉 SUCCESS! A progress notification has been successfully delivered to your phone!");
  } else {
    console.log("\n⚠️ SEND FAILED.");
    if (response.reason?.includes("structure") || response.reason?.includes("template")) {
      console.log("\n💡 HINT: This is because you have not submitted the template name 'weekly_student_progress_report' for Meta's approval yet.");
      console.log("Please log in to your Meta App dashboard and create the template exactly as described in your walkthrough.md.");
    }
  }

  await closeDb();
}

main().catch(async (err) => {
  console.error("❌ Test Script failed:", err);
  await closeDb();
});
