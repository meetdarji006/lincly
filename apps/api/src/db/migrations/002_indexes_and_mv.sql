-- All performance indexes and materialized view
-- Consolidated from: 003–009, 011–013, 015–016
-- Skipped: 002 (batch_statistics MV — dropped by 010, never needed on fresh DB)
--          010 (drop batch_statistics — nothing to drop on fresh DB)
-- Deduplicated: trgm indexes (009 vs 013), otp/refresh indexes (011 vs 012)

-- ── Extensions ────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ── Users ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_name             ON users(name);
CREATE INDEX IF NOT EXISTS idx_users_name_trgm        ON users USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_users_email_trgm       ON users USING GIN (email gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_users_institute_role   ON users(institute_id, role) WHERE role = 'owner';
CREATE INDEX IF NOT EXISTS idx_users_role             ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active        ON users(is_active, role) WHERE is_active = false;

-- ── Students ──────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_students_institute_user_cov
  ON students(institute_id, user_id)
  INCLUDE (phone, parent_name, parent_phone, standard, address, date_of_birth, is_active);
CREATE INDEX IF NOT EXISTS idx_students_standard_trgm ON students USING GIN (standard gin_trgm_ops);

-- ── Batches ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_batches_institute_status_cov
  ON batches(institute_id, status) INCLUDE (name, standard);

-- ── Batch Students ────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_batch_students_tenant_check
  ON batch_students(batch_id, student_id);

-- ── Attendance ────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_attendance_batch_institute_cov
  ON attendance(batch_id, institute_id) INCLUDE (status);
CREATE INDEX IF NOT EXISTS idx_attendance_dashboard_cov
  ON attendance(batch_id, date) INCLUDE (status);

-- ── Tests ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_tests_batch_date_cov
  ON tests(batch_id, date DESC) INCLUDE (id, max_marks, subject_name);
CREATE INDEX IF NOT EXISTS idx_tests_batch_dashboard_cov
  ON tests(batch_id, date DESC) INCLUDE (title, max_marks);

-- ── Test Marks ────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_test_marks_test_cov
  ON test_marks(test_id) INCLUDE (student_id, marks_obtained);

-- ── Assignments ───────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_batch_assignments_batch_institute
  ON batch_assignments(batch_id, institute_id);
CREATE INDEX IF NOT EXISTS idx_completions_assignment_cov
  ON batch_assignment_completions(assignment_id) INCLUDE (student_id, is_done, updated_at);

-- ── Fees ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_fees_list_cov
  ON fees(batch_id, fee_period) INCLUDE (student_id, status, amount, paid_amount);
CREATE INDEX IF NOT EXISTS idx_fees_tenant_check_cov
  ON fees(student_id, batch_id, fee_period, institute_id) INCLUDE (status, amount, paid_amount);
CREATE INDEX IF NOT EXISTS idx_fees_student_id
  ON fees(student_id);

-- ── Refresh Tokens ────────────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS uq_refresh_tokens_hash  ON refresh_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id     ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expired     ON refresh_tokens(expires_at);

-- ── OTP Verifications ─────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_otp_verifications_email      ON otp_verifications(email);
CREATE INDEX IF NOT EXISTS idx_otp_verifications_expires_at ON otp_verifications(expires_at);

-- ── Subscriptions ─────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_subscriptions_razorpay_order_id ON subscriptions(razorpay_order_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscriptions_razorpay_payment_id
  ON subscriptions(razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL;

-- ── Materials ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_batch_materials_batch_created
  ON batch_materials(batch_id, created_at DESC);

-- ── WhatsApp ──────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_institute_id
  ON whatsapp_configs(institute_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_token_expired_at
  ON whatsapp_configs(token_expired_at)
  WHERE token_expired_at IS NOT NULL;

-- ── Batch Dashboard Summary MV ────────────────────────────────────────────
DROP MATERIALIZED VIEW IF EXISTS batch_dashboard_summary;

CREATE MATERIALIZED VIEW batch_dashboard_summary AS
SELECT
  b.id AS batch_id,
  b.institute_id,
  b.name AS batch_name,
  b.standard,
  b.fee_type,
  b.base_fee,

  -- Overview
  (SELECT COUNT(*)::int FROM batch_students WHERE batch_id = b.id) AS total_students,
  (SELECT COUNT(*)::int FROM batch_students bs JOIN students s ON bs.student_id = s.id WHERE bs.batch_id = b.id AND s.is_active) AS active_students,
  (SELECT COALESCE(jsonb_agg(bs.subject_name ORDER BY bs.subject_name), '[]'::jsonb) FROM batch_subjects bs WHERE bs.batch_id = b.id) AS subjects,
  (SELECT COALESCE(jsonb_agg(u.name ORDER BY u.name), '[]'::jsonb) FROM batch_teachers bt JOIN teachers t ON bt.teacher_id = t.id JOIN users u ON t.user_id = u.id WHERE bt.batch_id = b.id) AS teachers,

  -- Attendance
  (SELECT CASE WHEN COUNT(*) > 0
    THEN jsonb_build_object(
      'overallPct', ROUND(COUNT(*) FILTER (WHERE a.status IN ('PRESENT','LATE','HALF_DAY'))::numeric / COUNT(*) * 100)::int,
      'todayPct', CASE WHEN COUNT(*) FILTER (WHERE a.date = CURRENT_DATE) > 0
        THEN ROUND(COUNT(*) FILTER (WHERE a.date = CURRENT_DATE AND a.status IN ('PRESENT','LATE','HALF_DAY'))::numeric / COUNT(*) FILTER (WHERE a.date = CURRENT_DATE) * 100)::int
        ELSE 0 END
    ) ELSE jsonb_build_object('overallPct', 0, 'todayPct', 0) END
  FROM attendance a WHERE a.batch_id = b.id) AS attendance_stats,
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('name', sub.name, 'percentage', sub.percentage) ORDER BY sub.percentage), '[]'::jsonb)
   FROM (SELECT u.name, ROUND(COUNT(CASE WHEN a.status IN ('PRESENT','LATE','HALF_DAY') THEN 1 END)::numeric / NULLIF(COUNT(a.id), 0) * 100)::int AS percentage
         FROM attendance a JOIN students s ON a.student_id = s.id JOIN users u ON s.user_id = u.id
         WHERE a.batch_id = b.id GROUP BY s.id, u.name
         HAVING ROUND(COUNT(CASE WHEN a.status IN ('PRESENT','LATE','HALF_DAY') THEN 1 END)::numeric / NULLIF(COUNT(a.id), 0) * 100) < 75) sub
  ) AS low_attendance_students,
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('date', d.date::text, 'percentage', d.percentage) ORDER BY d.date), '[]'::jsonb)
   FROM (
     SELECT d.date, ROUND(COUNT(CASE WHEN a.status IN ('PRESENT','LATE','HALF_DAY') THEN 1 END)::numeric / COUNT(*) * 100) AS percentage
     FROM (SELECT DISTINCT date FROM attendance WHERE batch_id = b.id ORDER BY date DESC LIMIT 7) d
     JOIN attendance a ON a.date = d.date AND a.batch_id = b.id
     GROUP BY d.date
   ) d
  ) AS attendance_trend,

  -- Performance
  (SELECT CASE WHEN COUNT(*) > 0
    THEN jsonb_build_object(
      'avgBatchScore', ROUND(AVG(pct))::int,
      'highestScore', COALESCE(ROUND(MAX(pct))::int, 0),
      'lowestScore', COALESCE(ROUND(MIN(pct))::int, 0),
      'passFailPct', ROUND(COUNT(*) FILTER (WHERE pct >= 40)::numeric / COUNT(*) * 100)::int
    ) ELSE jsonb_build_object('avgBatchScore', 0, 'highestScore', 0, 'lowestScore', 0, 'passFailPct', 0) END
   FROM (SELECT (tm.marks_obtained::numeric / NULLIF(t.max_marks, 0)) * 100 AS pct
         FROM test_marks tm JOIN tests t ON tm.test_id = t.id
         WHERE t.batch_id = b.id AND tm.marks_obtained IS NOT NULL AND t.max_marks > 0) mp
  ) AS performance_stats,
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('title', sub.title, 'average', sub.average) ORDER BY sub.date DESC), '[]'::jsonb)
   FROM (SELECT t.title, t.date, ROUND(AVG(tm.marks_obtained::numeric / NULLIF(t.max_marks, 0) * 100))::int AS average
         FROM (SELECT id, title, date, max_marks FROM tests WHERE batch_id = b.id ORDER BY date DESC LIMIT 5) t
         JOIN test_marks tm ON tm.test_id = t.id
         WHERE tm.marks_obtained IS NOT NULL AND t.max_marks > 0
         GROUP BY t.id, t.title, t.date) sub
  ) AS test_averages,
  (SELECT COALESCE(jsonb_agg(jsonb_build_object('name', sub.name, 'compositeScore', sub.composite_score) ORDER BY sub.composite_score DESC), '[]'::jsonb)
   FROM (SELECT u.name, ROUND(AVG((tm.marks_obtained::numeric / NULLIF(t.max_marks, 0)) * 100))::int AS composite_score
         FROM test_marks tm JOIN tests t ON tm.test_id = t.id
         JOIN students s ON tm.student_id = s.id JOIN users u ON s.user_id = u.id
         WHERE t.batch_id = b.id AND tm.marks_obtained IS NOT NULL AND t.max_marks > 0
         GROUP BY s.id, u.name
         ORDER BY composite_score DESC LIMIT 5) sub
  ) AS top_students,

  -- Assignments
  (SELECT COUNT(*)::int FROM batch_assignments WHERE batch_id = b.id) AS total_assignments,
  (SELECT COUNT(*) FILTER (WHERE bac.is_done)::int
   FROM batch_assignment_completions bac JOIN batch_assignments ba ON bac.assignment_id = ba.id
   WHERE ba.batch_id = b.id
  ) AS completed_submissions,

  b.updated_at AS last_updated
FROM batches b
WHERE b.status = 'active';

CREATE UNIQUE INDEX IF NOT EXISTS idx_batch_dashboard_summary_batch     ON batch_dashboard_summary(batch_id);
CREATE INDEX IF NOT EXISTS idx_batch_dashboard_summary_institute         ON batch_dashboard_summary(institute_id);

CREATE OR REPLACE FUNCTION refresh_batch_dashboard_summary()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY batch_dashboard_summary;
END;
$$;

-- ── ANALYZE ───────────────────────────────────────────────────────────────
ANALYZE users;
ANALYZE students;
ANALYZE batches;
ANALYZE batch_students;
ANALYZE attendance;
ANALYZE tests;
ANALYZE test_marks;
ANALYZE batch_assignments;
ANALYZE batch_assignment_completions;
ANALYZE fees;
ANALYZE refresh_tokens;
ANALYZE otp_verifications;
ANALYZE subscriptions;
ANALYZE batch_materials;
ANALYZE whatsapp_configs;
