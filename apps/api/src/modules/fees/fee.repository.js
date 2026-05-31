import { and, eq, inArray, sql, ilike, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batches, batchStudents } from "../../db/schema/batches.js";
import { fees } from "../../db/schema/fees.js";
import { students } from "../../db/schema/students.js";
import { users } from "../../db/schema/users.js";

export async function findBatchByInstitute(batchId, instituteId) {
  const [batch] = await db.select({ id: batches.id, name: batches.name }).from(batches).where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId)));
  return batch || null;
}

export async function listBatchStudents(batchId) {
  return db
    .select({
      studentId: batchStudents.studentId,
      name: users.name,
      email: users.email,
      standard: students.standard,
      phone: students.phone,
    })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(eq(batchStudents.batchId, batchId))
    .orderBy(users.name);
}

export async function listFeeRecords({ batchId, feePeriod, instituteId, studentIds }) {
  if (studentIds.length === 0) return [];
  return db
    .select()
    .from(fees)
    .where(and(eq(fees.batchId, batchId), eq(fees.feePeriod, feePeriod), eq(fees.instituteId, instituteId), inArray(fees.studentId, studentIds)));
}

export async function listBatchStudentIds(batchId) {
  return db.select({ studentId: batchStudents.studentId }).from(batchStudents).where(eq(batchStudents.batchId, batchId));
}

export async function upsertBulkFees({ instituteId, batchId, feePeriod, amount, dueDate, studentIds }) {
  if (studentIds.length === 0) return;
  await db
    .insert(fees)
    .values(studentIds.map((studentId) => ({ instituteId, batchId, studentId, feePeriod, amount, dueDate: dueDate || null, paidAmount: 0, status: "unpaid" })))
    .onConflictDoUpdate({
      target: [fees.studentId, fees.batchId, fees.feePeriod],
      set: {
        amount: sql`excluded.amount`,
        dueDate: sql`excluded.due_date`,
        updatedAt: sql`now()`,
      },
    });
}

export async function findFeeByInstitute(feeId, instituteId) {
  const [fee] = await db.select().from(fees).where(and(eq(fees.id, feeId), eq(fees.instituteId, instituteId)));
  return fee || null;
}

export async function updateFeeRecord(feeId, updates) {
  await db.update(fees).set(updates).where(eq(fees.id, feeId));
}

export async function createFeeRecord(values) {
  const [fee] = await db.insert(fees).values(values).returning();
  return fee;
}

export async function countBatchFees({ batchId, feePeriod, search, status }) {
  if (status) {
    const [{ count }] = await db
      .select({ count: sql`count(*)` })
      .from(fees)
      .innerJoin(batchStudents, eq(fees.studentId, batchStudents.studentId))
      .innerJoin(students, eq(batchStudents.studentId, students.id))
      .innerJoin(users, eq(students.userId, users.id))
      .where(and(
        eq(fees.batchId, batchId),
        eq(fees.feePeriod, feePeriod),
        eq(fees.status, status),
        search ? or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`)) : undefined,
      ));
    return Number(count);
  }

  const conditions = [eq(batchStudents.batchId, batchId)];
  if (search) {
    conditions.push(or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`)));
  }

  const [{ count }] = await db
    .select({ count: sql`count(*)` })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(and(...conditions));
  return Number(count);
}

export async function summarizeBatchFeesSQL({ batchId, feePeriod }) {
  const rows = await db.execute(sql`
    SELECT
      COUNT(DISTINCT bs.student_id)::int AS total,
      COUNT(DISTINCT bs.student_id) FILTER (WHERE f.status = 'paid')::int AS paid,
      COUNT(DISTINCT bs.student_id) FILTER (WHERE f.status = 'partial')::int AS partial,
      COALESCE(SUM(f.amount), 0)::int AS expected_revenue,
      COALESCE(SUM(f.paid_amount), 0)::int AS collected
    FROM batch_students bs
    LEFT JOIN fees f ON f.student_id = bs.student_id
      AND f.batch_id = bs.batch_id
      AND f.fee_period = ${feePeriod}
    WHERE bs.batch_id = ${batchId}
  `);
  const r = rows.rows[0] || {};
  const total = Number(r.total ?? 0);
  const paid = Number(r.paid ?? 0);
  const partial = Number(r.partial ?? 0);
  const expectedRevenue = Number(r.expected_revenue ?? 0);
  const collected = Number(r.collected ?? 0);
  return {
    total,
    paid,
    partial,
    unpaid: total - paid - partial,
    expectedRevenue,
    collected,
    pending: expectedRevenue - collected,
  };
}

export async function summarizeBatchFees({ batchId, feePeriod, search }) {
  const searchPattern = search ? `%${search}%` : null;

  const rows = await db.execute(sql`
    SELECT
      COUNT(DISTINCT bs.student_id)::int AS total,
      COUNT(DISTINCT bs.student_id) FILTER (WHERE f.status = 'paid')::int AS paid,
      COUNT(DISTINCT bs.student_id) FILTER (WHERE f.status = 'partial')::int AS partial,
      COALESCE(SUM(f.amount), 0)::int AS expected_revenue,
      COALESCE(SUM(f.paid_amount), 0)::int AS collected
    FROM batch_students bs
    LEFT JOIN fees f ON f.student_id = bs.student_id
      AND f.batch_id = bs.batch_id
      AND f.fee_period = ${feePeriod}
    INNER JOIN students s ON s.id = bs.student_id
    INNER JOIN users u ON u.id = s.user_id
    WHERE bs.batch_id = ${batchId}
      AND (${searchPattern}::text IS NULL OR u.name ILIKE ${searchPattern} OR u.email ILIKE ${searchPattern})
  `);
  const r = rows.rows[0] || {};
  const total = Number(r.total ?? 0);
  const paid = Number(r.paid ?? 0);
  const partial = Number(r.partial ?? 0);
  const expectedRevenue = Number(r.expected_revenue ?? 0);
  const collected = Number(r.collected ?? 0);
  
  return {
    total,
    paid,
    partial,
    unpaid: total - paid - partial,
    expectedRevenue,
    collected,
    pending: expectedRevenue - collected,
  };
}

export async function listBatchFeesPage({ batchId, feePeriod, instituteId, search, status, limit, offset }) {
  const conditions = [eq(batchStudents.batchId, batchId)];
  
  if (search) {
    conditions.push(or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`)));
  }

  const query = db
    .select({
      studentId: batchStudents.studentId,
      name: users.name,
      email: users.email,
      standard: students.standard,
      phone: students.phone,
      feeId: fees.id,
      amount: fees.amount,
      paidAmount: fees.paidAmount,
      status: fees.status,
      dueDate: fees.dueDate,
      notes: fees.notes,
    })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id));

  // If a specific status is requested, we INNER JOIN to filter out non-matching fee records.
  // Exception: 'unpaid' is the default for missing records, but currently the frontend only
  // expects actual 'unpaid' records, or we left join and filter in memory.
  // Actually, since we want to handle pagination correctly, we do it in SQL:
  if (status) {
    query.innerJoin(fees, and(
      eq(fees.studentId, batchStudents.studentId),
      eq(fees.batchId, batchId),
      eq(fees.feePeriod, feePeriod),
      eq(fees.instituteId, instituteId),
      eq(fees.status, status)
    ));
  } else {
    query.leftJoin(fees, and(
      eq(fees.studentId, batchStudents.studentId),
      eq(fees.batchId, batchId),
      eq(fees.feePeriod, feePeriod),
      eq(fees.instituteId, instituteId)
    ));
  }

  const rows = await query
    .where(and(...conditions))
    .orderBy(users.name)
    .limit(limit)
    .offset(offset);

  // Map to the same structure as before (handling nulls from LEFT JOIN)
  return rows.map((row) => ({
    studentId: row.studentId,
    name: row.name,
    email: row.email,
    standard: row.standard,
    phone: row.phone,
    feeId: row.feeId ?? null,
    amount: row.amount ?? null,
    paidAmount: row.paidAmount ?? 0,
    status: row.status ?? "unpaid",
    dueDate: row.dueDate ?? null,
    notes: row.notes ?? null,
  }));
}
