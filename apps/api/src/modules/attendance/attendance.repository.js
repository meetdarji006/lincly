import { and, eq, sql, gte, desc } from "drizzle-orm";
import { db } from "../../db/index.js";
import { attendance } from "../../db/schema/index.js";

export async function findAttendanceRecords({ batchId, date, instituteId }) {
  return db.query.attendance.findMany({
    where: and(
      eq(attendance.batchId, batchId),
      eq(attendance.date, date),
      eq(attendance.instituteId, instituteId)
    ),
  });
}

export async function upsertAttendanceRecords({ batchId, date, instituteId, records }) {
  if (records.length === 0) return;

  const values = records.map((record) => ({
    instituteId,
    batchId,
    studentId: record.studentId,
    date,
    status: record.status,
  }));

  await db
    .insert(attendance)
    .values(values)
    .onConflictDoUpdate({
      target: [attendance.batchId, attendance.studentId, attendance.date],
      set: {
        status: sql`EXCLUDED.status`,
        updatedAt: new Date(),
      },
    });
}

export async function findStudentMonthlyAttendance(studentId, instituteId, monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const startDate = new Date(year, month - 1, 1).toISOString().split("T")[0];
  const endDate = new Date(year, month, 0).toISOString().split("T")[0];

  const rows = await db.select({ date: attendance.date, status: attendance.status })
    .from(attendance)
    .where(and(
      eq(attendance.studentId, studentId),
      eq(attendance.instituteId, instituteId),
      gte(attendance.date, startDate),
      sql`${attendance.date} <= ${endDate}`
    ))
    .orderBy(desc(attendance.date));

  const stats = { TOTAL: 0, PRESENT: 0, ABSENT: 0 };
  const records = [];

  for (const row of rows) {
    records.push({ date: row.date, status: row.status });
    stats.TOTAL += 1;
    const status = (row.status || "").toUpperCase();
    if (status === "PRESENT") stats.PRESENT += 1;
    else if (status === "ABSENT") stats.ABSENT += 1;
  }

  return { stats, records };
}

export async function findAvailableAttendanceMonths(studentId, instituteId) {
  const rows = await db.select({
    monthKey: sql`to_char(${attendance.date}, 'YYYY-MM')`,
  })
  .from(attendance)
  .where(and(
    eq(attendance.studentId, studentId),
    eq(attendance.instituteId, instituteId)
  ))
  .groupBy(sql`to_char(${attendance.date}, 'YYYY-MM')`)
  .orderBy(sql`to_char(${attendance.date}, 'YYYY-MM') DESC`);

  return rows.map((r) => r.monthKey);
}
