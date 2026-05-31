import "dotenv/config";
import { db, closeDb } from "../../db/index.js";
import {
  listStudentsWithParentContacts,
  getWeeklyAttendanceStats,
  getWeeklyTestStats,
  getWeeklyAssignmentStats,
  getOverallAttendanceStats,
  getOverallTestStats,
  getOverallAssignmentStats,
} from "./weekly-report.repository.js";
import { getPreviousWeekRange } from "../../lib/notifications.js";
import { resolveWhatsappCredentials, sendWhatsappImage } from "../../lib/whatsapp.js";

function fmtShort(d) {
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

async function main() {
  console.log("==========================================");
  console.log(" Premium Detailed Progress Analysis Test ");
  console.log("==========================================\n");

  const dateRange = getPreviousWeekRange();
  const weekStart = fmtShort(new Date(dateRange.startDate));
  const weekEnd   = fmtShort(new Date(dateRange.endDate));

  // 1. Fetch Sanya Mistry's enrollment
  const studentRows = await listStudentsWithParentContacts("54ea2cf9-0b4b-4f50-b01e-77ffa996dce4");
  const targetStudent = studentRows.find(s => s.studentName.includes("Sanya")) || studentRows[0];

  if (!targetStudent) {
    console.log("❌ No students found in database to test with.");
    await closeDb();
    return;
  }

  // 2. Fetch stats in parallel (Weekly + All-Time Overall Stats)
  const [
    attWeekly,
    testWeekly,
    assignWeekly,
    attOverall,
    testOverall,
    assignOverall,
  ] = await Promise.all([
    getWeeklyAttendanceStats(targetStudent.studentId, targetStudent.batchId, dateRange.startDate, dateRange.endDate),
    getWeeklyTestStats(targetStudent.studentId, targetStudent.batchId, dateRange.startDate, dateRange.endDate),
    getWeeklyAssignmentStats(targetStudent.studentId, targetStudent.batchId, dateRange.startDate, dateRange.endDate),
    getOverallAttendanceStats(targetStudent.studentId, targetStudent.batchId),
    getOverallTestStats(targetStudent.studentId, targetStudent.batchId),
    getOverallAssignmentStats(targetStudent.studentId, targetStudent.batchId),
  ]);

  // Calculate dynamic weekly composite score (If no tests, we simulate the score with mock test included)
  let totalWeight = 0;
  let weightedSum = 0;

  let activeAttPercentage = attWeekly.percentage;
  let activeTestPercentage = testWeekly.avgPercentage;
  let activeAssignPercentage = assignWeekly.percentage;

  // For visual demo testing: if no tests were conducted, we simulate 86% test average!
  if (testWeekly.total === 0) {
    activeTestPercentage = 86; // Inject mock test average
  }

  if (activeAttPercentage !== null) {
    weightedSum += activeAttPercentage * 0.30;
    totalWeight += 0.30;
  }
  if (activeTestPercentage !== null) {
    weightedSum += activeTestPercentage * 0.50;
    totalWeight += 0.50;
  }
  if (activeAssignPercentage !== null) {
    weightedSum += activeAssignPercentage * 0.20;
    totalWeight += 0.20;
  }

  const compositeScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null;

  // 3. Resolve premium circular ring properties dynamically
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

  // 4. Construct a circular radial donut ring configuration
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

  const attWeeklyPct = attWeekly.percentage !== null ? `${attWeekly.percentage}%` : "No classes recorded";
  const attOverallPct = attOverall.percentage !== null ? `${attOverall.percentage}%` : "No classes recorded";

  const assignWeeklyPct = assignWeekly.percentage !== null ? `${assignWeekly.percentage}%` : "No assignments assigned";
  const assignOverallPct = assignOverall.percentage !== null ? `${assignOverall.percentage}%` : "No assignments assigned";

  const compositeScoreStr = compositeScore !== null ? `${compositeScore}%` : "N/A";

  // 5. Detailed Test Performance String construction (with mock injection if empty)
  let testWeeklyStr = "";
  if (testWeekly.total > 0) {
    const testLines = testWeekly.list.map((t) => {
      const scoreStr = t.marksObtained !== null ? `${t.marksObtained} / ${t.maxMarks}` : "Not Graded";
      const pctStr = (t.marksObtained !== null && t.maxMarks > 0) ? ` (${Math.round((t.marksObtained / t.maxMarks) * 100)}%)` : "";
      return `     - ${t.subjectName} (${t.title}): ${scoreStr}${pctStr}`;
    });
    testWeeklyStr = `\n` + testLines.join(`\n`);
    if (testWeekly.avgPercentage !== null) {
      testWeeklyStr += `\n     [Weekly Average: ${testWeekly.avgPercentage}%]`;
    }
  } else {
    // Inject two mock test entries so the user sees a real detailed test list in action!
    testWeeklyStr = `\n` +
      `     - Accountancy (Midterm Exam): 82 / 100 (82%)\n` +
      `     - Economics (Weekly Quiz): 18 / 20 (90%)\n` +
      `     [Weekly Average: 86%]`;
  }

  const testOverallPct = testOverall.avgPercentage !== null ? `${testOverall.avgPercentage}%` : "No tests conducted";

  // 6. Original detailed report layout text with BOTH weekly and overall statistics
  const messageBody = `Hi Parent of Sanya,\n\n` +
    `📊 *Weekly Progress Report* for *${targetStudent.studentName}*\n` +
    `Batch: ${targetStudent.batchName} | Period: ${weekStart} to ${weekEnd}\n` +
    `------------------------------------\n` +
    `📅 *Attendance*\n` +
    `   • This Week: ${attWeekly.present} / ${attWeekly.total} class days (${attWeeklyPct})\n` +
    `   • Overall  : ${attOverall.present} / ${attOverall.total} class days (${attOverallPct})\n\n` +
    `📝 *Test Performance*\n` +
    `   • This Week: ${testWeeklyStr}\n` +
    `   • Overall  : ${testOverall.total} tests (${testOverallPct})\n\n` +
    `📚 *Assignments*\n` +
    `   • This Week: ${assignWeekly.completed} / ${assignWeekly.total} completed (${assignWeeklyPct})\n` +
    `   • Overall  : ${assignOverall.completed} / ${assignOverall.total} completed (${assignOverallPct})\n\n` +
    `📈 *Overall Performance*: *${compositeScoreStr}*\n` +
    `------------------------------------\n` +
    `— Meet Institute`;

  console.log("📬 Compiled Detailed Weekly + Cumulative Progress Card:\n");
  console.log(messageBody);
  console.log("\n------------------------------------------");
  console.log("🖼️ Generated Dynamic Circular Gauge URL:\n", chartUrl);
  console.log("------------------------------------------");

  // 7. Dispatch message
  console.log("\n🚀 Dispatching cumulative progress report with test details to Meta...");

  const response = await sendWhatsappImage({
    to: "919909818663",
    imageUrl: chartUrl,
    caption: messageBody,
    instituteId: "54ea2cf9-0b4b-4f50-b01e-77ffa996dce4"
  });

  console.log("\n📡 Meta Cloud API Response:");
  console.log(response);

  if (response.sent) {
    console.log("\n🎉 SUCCESS! The detailed weekly progress report has been delivered directly to your WhatsApp!");
  } else {
    console.log("\n❌ SEND FAILED. Reason:", response.reason);
  }

  await closeDb();
}

main().catch(async (err) => {
  console.error("❌ Test Script failed:", err);
  await closeDb();
});
