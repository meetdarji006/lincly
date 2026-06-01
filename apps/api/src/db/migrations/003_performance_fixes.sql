
-- ── Migration 003: Performance Fixes & Schema Corrections ─────────────────
-- Run this after deploying the updated codebase.

-- ── Fix #9: Make parent fields and standard nullable for self-join students ─
-- Previously NOT NULL, which caused a DB constraint error when a student
-- joined via invite link without providing parent/standard info.
ALTER TABLE students
  ALTER COLUMN parent_name  DROP NOT NULL,
  ALTER COLUMN parent_phone DROP NOT NULL,
  ALTER COLUMN standard     DROP NOT NULL;

-- ── Fix #4: Functional index for to_char(date, 'YYYY-MM') queries ──────────
-- findAvailableAttendanceMonths groups by to_char(date, 'YYYY-MM') but the
-- regular date index can't be used on a function expression. This functional
-- index enables index-only scans for the month-listing query.
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_attendance_student_month
  ON attendance (student_id, institute_id, to_char(date, 'YYYY-MM') DESC);

-- ── Fix #2: Covering index combining institute_id + approval_status + is_active
-- Queries that filter on both conditions can use this single index instead of
-- two separate indexes with a recheck step.
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_students_institute_status_active
  ON students (institute_id, approval_status, is_active)
  INCLUDE (user_id, phone, standard);

-- ── Fix #7: Index for per-student fee ledger scan ─────────────────────────
-- student_id alone is covered by the unique index (student_id, batch_id, fee_period),
-- but an index starting with (student_id, fee_period DESC) enables faster
-- queries for "show all periods for a student" without full-index scans.
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_fees_student_period
  ON fees (student_id, fee_period DESC)
  INCLUDE (batch_id, amount, paid_amount, status);

-- ── Update statistics after schema changes ────────────────────────────────
ANALYZE students;
ANALYZE fees;
ANALYZE attendance;
