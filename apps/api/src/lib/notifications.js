/**
 * Weekly Student Progress Analysis — WhatsApp Notification
 * ───────────────────────────────────────────────────────
 *
 * Sends a highly-detailed weekly progress report card to each student's parent
 * matching the portal's student dashboard layout, incorporating both weekly
 * and cumulative overall stats, along with a circular radial score widget.
 *
 * ─── WhatsApp Template Required ──────────────────────────────────────────────
 *
 *   Template name  : weekly_student_progress_report
 *   Category       : UTILITY
 *   Language       : en_US  (set WHATSAPP_TEMPLATE_LANG in .env to change)
 *
 *   Sample template body (submit to Meta for approval):
 *   ─────────────────────────────────────────────────────
 *   Hi {{1}},
 *
 *   📊 *Weekly Progress Report* for *{{2}}*
 *   Batch: {{3}} | Period: {{4}} to {{5}}
 *   ------------------------------------
 *   📅 *Attendance*
 *      • This Week: {{6}} class days ({{7}})
 *      • Overall  : {{8}} class days ({{9}})
 *
 *   📝 *Test Performance*
 *      • This Week: {{10}}
 *      • Overall  : {{11}} tests ({{12}})
 *
 *   📚 *Assignments*
 *      • This Week: {{13}} completed ({{14}})
 *      • Overall  : {{15}} completed ({{16}})
 *
 *   📈 *Overall Performance*: *{{17}}*
 *   ------------------------------------
 *   — {{18}}
 *   ─────────────────────────────────────────────────────
 */

import { logger } from "../middleware/logger.js";
import { env }    from "../config/env.js";
import { enqueueBackground } from "./task-queue.js";
import { sendWhatsappTemplate, sendWhatsappImage } from "./whatsapp.js";
import { db } from "../db/index.js";
import { eq, and, inArray } from "drizzle-orm";
import { students, users, batches, tests } from "../db/schema/index.js";
import {
  listAllActiveInstitutes,
  listStudentsWithParentContacts,
} from "../modules/integrations/weekly-report.repository.js";
import { loadInstituteReportStats } from "../modules/integrations/weekly-report-stats.js";
import {
  fmtShort,
  formatPhone,
  getPreviousWeekRange,
  getCurrentWeekRange
} from "./notifications/utils.js";
export { getPreviousWeekRange, getCurrentWeekRange };

// ─── Core weekly report sender ────────────────────────────────────────────────

/**
 * Send weekly progress report WhatsApp messages with portal-matching radial gauges and overall stats.
 *
 * @param {object} opts
 * @param {string}   opts.instituteId
 * @param {string}   opts.instituteName
 * @param {string}   opts.startDate  — YYYY-MM-DD (Monday of the week)
 * @param {string}   opts.endDate    — YYYY-MM-DD (Sunday of the week)
 */
export async function sendWeeklyReportForInstitute({ instituteId, instituteName, startDate, endDate }) {
  const lang = env.WHATSAPP_TEMPLATE_LANG || "en_US";

  const weekStart = fmtShort(new Date(startDate));
  const weekEnd   = fmtShort(new Date(endDate));

  // Fetch every active student + their batch enrollments
  const studentRows = await listStudentsWithParentContacts(instituteId);

  if (!studentRows.length) {
    logger.info({ instituteId }, "[WeeklyReport] No students found, skipping");
    return { sent: 0, skipped: 0 };
  }

  let sent    = 0;
  let skipped = 0;

  // Group by studentId to handle multi-batch students
  const byStudent = new Map();
  for (const row of studentRows) {
    if (!byStudent.has(row.studentId)) {
      byStudent.set(row.studentId, { ...row, batches: [] });
    }
    byStudent.get(row.studentId).batches.push({ batchId: row.batchId, batchName: row.batchName });
  }

  const stats = await loadInstituteReportStats(instituteId, startDate, endDate);

  const reportingTasks = [];
  for (const [, student] of byStudent) {
    const to = formatPhone(student.parentPhone);
    if (!to) { skipped++; continue; }

    for (const { batchId, batchName } of student.batches) {
      reportingTasks.push({ student, batchId, batchName, to });
    }
  }

  const CONCURRENCY_LIMIT = 8;
  for (let i = 0; i < reportingTasks.length; i += CONCURRENCY_LIMIT) {
    const chunk = reportingTasks.slice(i, i + CONCURRENCY_LIMIT);
    await Promise.all(
      chunk.map(async ({ student, batchId, batchName, to }) => {
        try {
          const attWeekly = stats.getWeeklyAttendance(student.studentId, batchId);
          const testWeekly = stats.getWeeklyTests(student.studentId, batchId);
          const assignWeekly = stats.getWeeklyAssignments(student.studentId, batchId);
          const attOverall = stats.getOverallAttendance(student.studentId, batchId);
          const testOverall = stats.getOverallTests(student.studentId, batchId);
          const assignOverall = stats.getOverallAssignments(student.studentId, batchId);

          // Skip if there was absolutely no weekly activity recorded (no classes, no tests, no assignments)
          if (attWeekly.total === 0 && testWeekly.total === 0 && assignWeekly.total === 0) {
            skipped++;
            return;
          }

          // Calculate Dynamic Overall Score (weighted average of active categories)
          let totalWeight = 0;
          let weightedSum = 0;

          if (attWeekly.percentage !== null) {
            weightedSum += attWeekly.percentage * 0.30;
            totalWeight += 0.30;
          }
          if (testWeekly.avgPercentage !== null) {
            weightedSum += testWeekly.avgPercentage * 0.50;
            totalWeight += 0.50;
          }
          if (assignWeekly.percentage !== null) {
            weightedSum += assignWeekly.percentage * 0.20;
            totalWeight += 0.20;
          }

          const compositeScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null;

          // 1. Resolve dynamic status color & label matching the portal dashboard score thresholds
          let scoreColor = "#6366F1"; // Indigo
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

          // 2. Generate a gorgeous, premium Circular radial gauge widget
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

          // 3. String preparation
          const compositeScoreStr = compositeScore !== null ? `${compositeScore}%` : "N/A";

          // 4. Detailed Weekly Attendance string preparation
          let attWeeklyStr = "";
          if (attWeekly.total > 0) {
            attWeeklyStr = `     - Present : ${attWeekly.present} / ${attWeekly.total} class days\n` +
                           `     - Absent  : ${attWeekly.absent} / ${attWeekly.total} class days\n` +
                           `     - Score   : ${attWeekly.percentage !== null ? attWeekly.percentage + "%" : "N/A"}`;
          } else {
            attWeeklyStr = `     - No classes conducted`;
          }
          
          let attOverallStr = "";
          if (attOverall.total > 0) {
            attOverallStr = `     - Present : ${attOverall.present} / ${attOverall.total} class days\n` +
                            `     - Score   : ${attOverall.percentage !== null ? attOverall.percentage + "%" : "N/A"}`;
          } else {
            attOverallStr = `     - No classes recorded`;
          }

          // 5. Detailed Weekly Test Performance string preparation
          let testWeeklyDetailStr = "";
          if (testWeekly.total > 0) {
            const testLines = testWeekly.list.map((t) => {
              const scoreStr = t.marksObtained !== null ? `${t.marksObtained} out of ${t.maxMarks}` : "Not Graded";
              const pctStr = (t.marksObtained !== null && t.maxMarks > 0) ? ` (${Math.round((t.marksObtained / t.maxMarks) * 100)}%)` : "";
              return `       - ${t.subjectName} (${t.title}): ${scoreStr}${pctStr}`;
            });
            testWeeklyDetailStr = testLines.join(`\n`) + `\n` +
                                  `     - Attempted: ${testWeekly.total} tests\n` +
                                  `     - Avg Score: ${testWeekly.avgPercentage !== null ? testWeekly.avgPercentage + "%" : "N/A"}`;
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

          // 6. Detailed Weekly Assignment string preparation
          let assignWeeklyStr = "";
          if (assignWeekly.total > 0) {
            assignWeeklyStr = `     - Completed : ${assignWeekly.completed} / ${assignWeekly.total}\n` +
                              `     - Completion: ${assignWeekly.percentage !== null ? assignWeekly.percentage + "%" : "N/A"}`;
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

          // 7. Build the detailed, beautiful textual caption (spacious weekly + cumulative structure)
          const messageBody = `Hi ${student.parentName || "Parent"},\n\n` +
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
            `— ${instituteName}`;

          await sendWhatsappImage({
            to,
            imageUrl: chartUrl,
            caption: messageBody,
            instituteId,
          })
            .then((result) => {
              if (result?.sent) sent++;
              else skipped++;
            })
            .catch((err) => {
              logger.warn({ err, to, studentName: student.studentName, batchName }, "[WeeklyReport] Send failed");
              skipped++;
            });
        } catch (err) {
          logger.error({ err, studentId: student.studentId }, "[WeeklyReport] Batch notification generation worker failed");
          skipped++;
        }
      })
    );
  }

  logger.info({ instituteId, instituteName, sent, skipped }, "[WeeklyReport] Institute report complete");
  return { sent, skipped };
}

/**
 * Run the weekly report for ALL institutes.
 * Called by the cron job every Sunday (or on demand).
 *
 * @param {{ startDate: string, endDate: string }} dateRange — ISO date strings
 */
export async function runWeeklyReportForAllInstitutes(dateRange) {
  if (env.WHATSAPP_NOTIFICATIONS_ENABLED !== "true") {
    logger.info("[WeeklyReport] Notifications disabled (WHATSAPP_NOTIFICATIONS_ENABLED != true). Skipping.");
    return;
  }

  logger.info({ ...dateRange }, "[WeeklyReport] Starting weekly report run for all institutes");

  const institutes = await listAllActiveInstitutes();
  logger.info({ count: institutes.length }, "[WeeklyReport] Institutes to process");

  let totalSent    = 0;
  let totalSkipped = 0;

  for (const institute of institutes) {
    try {
      const result = await sendWeeklyReportForInstitute({
        instituteId:   institute.id,
        instituteName: institute.name,
        startDate:     dateRange.startDate,
        endDate:       dateRange.endDate,
      });
      totalSent    += result.sent;
      totalSkipped += result.skipped;
    } catch (err) {
      logger.error({ err, instituteId: institute.id }, "[WeeklyReport] Failed for institute");
    }
  }

  logger.info({ totalSent, totalSkipped }, "[WeeklyReport] All institutes complete");
}



// ─── Real-Time Background Notifications ─────────────────────────────────────

/**
 * Sends a real-time WhatsApp TEMPLATE alert to the parents of ABSENT students in the background.
 *
 * ── WhatsApp Template Required ─────────────────────────────────────────────────────────
 *   Template name  : attendance_absent_alert
 *   Category       : UTILITY
 *   Language       : en_US
 *
 *   Body (submit to Meta for approval):
 *   Hi {{1}},
 *
 *   📅 *Attendance Alert*
 *   *{{2}}* was marked *ABSENT* from *{{3}}* class today ({{4}}).
 *
 *   Please contact us if this absence was unplanned.
 *
 *   — {{5}}
 * ─────────────────────────────────────────────────────────────────
 *
 * @param {object} opts
 * @param {string}   opts.instituteId
 * @param {string}   opts.instituteName  — institute display name for message footer
 * @param {string}   opts.batchId
 * @param {string}   opts.date        — YYYY-MM-DD
 * @param {Array}    opts.records     — Array of { studentId, status }
 */
export async function notifyAbsentee({ instituteId, instituteName = "Your Institute", batchId, date, records }) {
  if (env.WHATSAPP_NOTIFICATIONS_ENABLED !== "true") return;

  const absentRecords = records.filter((r) => r.status?.toUpperCase() === "ABSENT");
  if (absentRecords.length === 0) return;

  enqueueBackground("attendance-whatsapp", () =>
    runNotifyAbsentee({ instituteId, instituteName, batchId, date, records: absentRecords })
  );
}

async function runNotifyAbsentee({ instituteId, instituteName, batchId, date, records }) {
  const studentIds = records.map((r) => r.studentId);

  try {
    // 1. Fetch student contact info, parent names, batch names
    const studentDetails = await db
      .select({
        studentId:   students.id,
        studentName: users.name,
        parentName:  students.parentName,
        parentPhone: students.parentPhone,
        batchName:   batches.name,
      })
      .from(students)
      .innerJoin(users,   eq(students.userId, users.id))
      .innerJoin(batches, eq(batches.id, batchId))
      .where(
        and(
          inArray(students.id, studentIds),
          eq(students.instituteId, instituteId)
        )
      );

    if (studentDetails.length === 0) return;

    const formattedDate = fmtShort(new Date(date));
    const lang = env.WHATSAPP_TEMPLATE_LANG || "en_US";
    const tasks = [];

    for (const s of studentDetails) {
      const to = formatPhone(s.parentPhone);
      if (!to) continue;

      // Build template body parameters matching the attendance_absent_alert template:
      // {{1}} = parent name, {{2}} = student name, {{3}} = batch name,
      // {{4}} = date, {{5}} = institute name
      tasks.push(
        sendWhatsappTemplate({
          to,
          templateName: "attendance_absent_alert",
          languageCode: lang,
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: s.parentName || "Parent" },
                { type: "text", text: s.studentName },
                { type: "text", text: s.batchName },
                { type: "text", text: formattedDate },
                { type: "text", text: instituteName },
              ],
            },
          ],
          instituteId,
        }).catch((err) => {
          logger.error({ err, studentId: s.studentId }, "[AttendanceNotification] Template send failed");
        })
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    logger.error({ err }, "[AttendanceNotification] Background processing error");
  }
}

/**
 * Sends a real-time WhatsApp TEMPLATE alert to students/parents with test results in the background.
 *
 * ── WhatsApp Template Required ─────────────────────────────────────────────────────────
 *   Template name  : test_result_alert
 *   Category       : UTILITY
 *   Language       : en_US
 *
 *   Body (submit to Meta for approval):
 *   Hi {{1}},
 *
 *   📝 *Test Result Alert*
 *   *{{2}}* has received their grades:
 *
 *   • Subject : {{3}}
 *   • Exam    : {{4}}
 *   • Score   : *{{5}} out of {{6}}* ({{7}}%)
 *   • Batch   : {{8}}
 *
 *   Keep up the effort!
 *
 *   — {{9}}
 * ─────────────────────────────────────────────────────────────────
 *
 * @param {object} opts
 * @param {string}   opts.instituteId
 * @param {string}   opts.instituteName  — institute display name for message footer
 * @param {string}   opts.batchId
 * @param {string}   opts.testId
 * @param {Array}    opts.marks       — Array of { studentId, marksObtained, remarks }
 */
export async function notifyTestMarks({ instituteId, instituteName = "Your Institute", batchId, testId, marks }) {
  if (env.WHATSAPP_NOTIFICATIONS_ENABLED !== "true") return;

  const gradedMarks = marks.filter((m) => m.marksObtained !== null);
  if (gradedMarks.length === 0) return;

  enqueueBackground("test-marks-whatsapp", () =>
    runNotifyTestMarks({ instituteId, instituteName, batchId, testId, marks: gradedMarks })
  );
}

async function runNotifyTestMarks({ instituteId, instituteName, batchId, testId, marks }) {
  const studentIds = marks.map((m) => m.studentId);

  try {
    // 1. Fetch test details
    const [testDetail] = await db
      .select({
        title: tests.title,
        subjectName: tests.subjectName,
        maxMarks: tests.maxMarks,
        batchName: batches.name,
      })
      .from(tests)
      .innerJoin(batches, eq(batches.id, tests.batchId))
      .where(eq(tests.id, testId));

    if (!testDetail) return;

    // 2. Fetch student contact info
    const studentDetails = await db
      .select({
        studentId:   students.id,
        studentName: users.name,
        parentName:  students.parentName,
        parentPhone: students.parentPhone,
      })
      .from(students)
      .innerJoin(users, eq(students.userId, users.id))
      .where(
        and(
          inArray(students.id, studentIds),
          eq(students.instituteId, instituteId)
        )
      );

    if (studentDetails.length === 0) return;

    const lang = env.WHATSAPP_TEMPLATE_LANG || "en_US";
    const tasks = [];

    for (const s of studentDetails) {
      const markEntry = marks.find((m) => m.studentId === s.studentId);
      if (!markEntry) continue;

      const to = formatPhone(s.parentPhone);
      if (!to) continue;

      const scorePct = testDetail.maxMarks > 0
        ? String(Math.round((markEntry.marksObtained / testDetail.maxMarks) * 100))
        : "0";

      // Build template body parameters matching the test_result_alert template:
      // {{1}} = parent name, {{2}} = student name, {{3}} = subject,
      // {{4}} = exam title, {{5}} = marks obtained, {{6}} = max marks,
      // {{7}} = score %, {{8}} = batch name, {{9}} = institute name
      tasks.push(
        sendWhatsappTemplate({
          to,
          templateName: "test_result_alert",
          languageCode: lang,
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: s.parentName || "Parent" },
                { type: "text", text: s.studentName },
                { type: "text", text: testDetail.subjectName },
                { type: "text", text: testDetail.title },
                { type: "text", text: String(markEntry.marksObtained) },
                { type: "text", text: String(testDetail.maxMarks) },
                { type: "text", text: scorePct },
                { type: "text", text: testDetail.batchName },
                { type: "text", text: instituteName },
              ],
            },
          ],
          instituteId,
        }).catch((err) => {
          logger.error({ err, studentId: s.studentId }, "[TestMarksNotification] Template send failed");
        })
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    logger.error({ err }, "[TestMarksNotification] Background processing error");
  }
}
