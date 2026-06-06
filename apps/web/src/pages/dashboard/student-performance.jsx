import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, User, Phone, BookOpen, TrendingUp, CheckSquare, Award, AlertCircle } from "lucide-react";
import { useStudentPerformanceQuery } from "@/hooks/useStudentPerformance";

// ── Helpers ──────────────────────────────────────────────
function getScoreColor(pct) {
  if (pct >= 75) return "#22c55e";
  if (pct >= 50) return "#f59e0b";
  return "#ef4444";
}

function getScoreLabel(pct) {
  if (pct >= 80) return "Excellent";
  if (pct >= 65) return "Good";
  if (pct >= 50) return "Average";
  return "Needs Attention";
}

// ── Radial Ring ──────────────────────────────────────────
function RadialRing({ percentage, size = 140, stroke = 12, label }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percentage / 100) * circ;
  const color = getScoreColor(percentage);

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
        <text
          x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
          fill="#fff" fontSize={size * 0.22} fontWeight="700"
          style={{ transform: "rotate(90deg)", transformOrigin: "center" }}
        >
          {percentage}%
        </text>
      </svg>
      {label && <span className="text-xs text-text-muted font-medium">{label}</span>}
    </div>
  );
}

// ── Progress Bar ─────────────────────────────────────────
function ProgressBar({ label, value, max, percentage, sublabel }) {
  const color = getScoreColor(percentage);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-sm text-text-primary font-medium">{label}</span>
        <div className="flex items-center gap-2">
          {sublabel && <span className="text-xs text-text-muted">{sublabel}</span>}
          <span className="text-sm font-semibold" style={{ color }}>{percentage}%</span>
        </div>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${percentage}%`, background: color }}
        />
      </div>
    </div>
  );
}

// ── KPI Card ─────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sublabel, color }) {
  return (
    <div
      className="flex flex-col gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl border"
      style={{ background: `${color}08`, borderColor: `${color}20` }}
    >
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}15` }}>
          <Icon size={14} className="sm:w-4 sm:h-4" style={{ color }} />
        </div>
        <span className="text-[9px] sm:text-xs text-text-muted font-medium uppercase tracking-wider truncate">{label}</span>
      </div>
      <div className="flex items-end justify-between mt-1 sm:mt-0">
        <span className="text-lg sm:text-2xl font-bold text-text-primary leading-none">{value}%</span>
        {sublabel && <span className="text-[9px] sm:text-xs text-text-muted pb-0.5 truncate hidden sm:block">{sublabel}</span>}
      </div>
    </div>
  );
}

// ── Section Header ────────────────────────────────────────
function SectionHeader({ icon: Icon, title, accent = "#818cf8" }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${accent}20` }}>
        <Icon size={14} style={{ color: accent }} />
      </div>
      <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wider">{title}</h3>
      <div className="flex-1 h-px" style={{ background: `${accent}15` }} />
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────
function Skeleton({ className = "" }) {
  return <div className={`animate-pulse bg-white/5 rounded-lg ${className}`} />;
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Skeleton className="w-16 h-16 rounded-2xl" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-28" />
          <div className="flex gap-2 mt-1">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
      <Skeleton className="h-48" />
      <Skeleton className="h-64" />
    </div>
  );
}

// ── Main Panel ────────────────────────────────────────────
export default function StudentPerformancePanel({ studentId, studentName, onClose }) {
  const { data, isLoading, isError, error } = useStudentPerformanceQuery(studentId);
  const panelRef = useRef(null);

  // ESC key closes
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  // Support both wrapped { data: {...} } and unwrapped payloads
  const payload = data?.student ? data : data?.data;
  const student = payload?.student;
  const attendance = payload?.attendance;
  const tests = payload?.tests;
  const assignments = payload?.assignments;
  const compositeScore = payload?.compositeScore ?? 0;
  const batches = payload?.batches ?? [];


  const initials = (student?.name || studentName || "?")
    .split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        ref={panelRef}
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col bg-surface-elevated border-l border-border shadow-2xl"
        style={{
          width: "min(600px, 100vw)",
          animation: "slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* ── Drawer Header ── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-accent-400" />
            <h2 className="text-sm font-semibold text-text-primary">Student Performance</h2>
          </div>
          <button
            id="close-performance-panel"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto">
          {isLoading && <LoadingSkeleton />}

          {isError && (
            <div className="flex flex-col items-center justify-center gap-3 text-center p-8 min-h-[200px]">
              <AlertCircle size={40} className="text-red-400" />
              <p className="text-text-primary font-medium">Failed to load performance data</p>
              <p className="text-sm text-text-muted">
                {error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || "Please try again"}
              </p>
            </div>
          )}


          {student && (
            <div className="p-5 space-y-6">
              {/* ── Student Identity ── */}
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div className="flex items-start gap-4 w-full sm:w-auto">
                  <div
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-bold text-white shrink-0"
                    style={{ background: "linear-gradient(135deg, #818cf8, #6366f1)" }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-text-primary leading-tight truncate">{student.name}</h2>
                    <p className="text-xs sm:text-sm text-text-muted mt-0.5 truncate">{student.email}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="px-2 py-0.5 text-[10px] sm:text-[11px] bg-accent-400/10 text-accent-400 border border-accent-400/20 rounded-full font-medium">
                        Std {student.standard}
                      </span>
                      {batches.map((b) => (
                        <span key={b.batchId} className="px-2 py-0.5 text-[10px] sm:text-[11px] bg-white/5 text-text-secondary border border-border rounded-full truncate max-w-[120px]">
                          {b.batchName}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Mobile Extra details + Ring */}
                <div className="w-full sm:flex-1 sm:w-auto flex items-center justify-between sm:justify-end gap-4 mt-1 sm:mt-0 p-3 sm:p-0 bg-white/[0.02] sm:bg-transparent rounded-xl sm:rounded-none border sm:border-0 border-white/5">
                  <div className="flex flex-col gap-1.5 text-[11px] sm:text-xs text-text-muted">
                    <span className="flex items-center gap-1.5">
                      <Phone size={12} className="text-accent-400 sm:text-text-muted" />
                      {student.phone}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User size={12} className="text-accent-400 sm:text-text-muted" />
                      {student.parentName} · {student.parentPhone}
                    </span>
                  </div>
                  <div className="shrink-0 flex flex-col items-center gap-1">
                    <RadialRing percentage={compositeScore} size={60} stroke={6} />
                    <span
                      className="text-[9px] sm:text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5"
                      style={{
                        color: getScoreColor(compositeScore),
                        background: `${getScoreColor(compositeScore)}15`,
                      }}
                    >
                      {getScoreLabel(compositeScore)}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── KPI Cards ── */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <KpiCard
                  icon={User}
                  label="Attendance"
                  value={attendance.overall.percentage}
                  sublabel={`${attendance.overall.present}/${attendance.overall.total}`}
                  color="#22c55e"
                />
                <KpiCard
                  icon={BookOpen}
                  label="Tests"
                  value={tests.overall.avgPercentage}
                  sublabel={`${tests.overall.attempted}/${tests.overall.totalTests} tests`}
                  color="#818cf8"
                />
                <KpiCard
                  icon={CheckSquare}
                  label="Assignments"
                  value={assignments.overall.percentage}
                  sublabel={`${assignments.overall.completed}/${assignments.overall.total}`}
                  color="#f59e0b"
                />
              </div>

              {/* ── Attendance Section ── */}
              <div>
                <SectionHeader icon={User} title="Attendance" accent="#22c55e" />
                <div className="space-y-3">
                  {attendance.byBatch.length > 0 ? (
                    attendance.byBatch.map((b) => (
                      <ProgressBar
                        key={b.batchId}
                        label={b.batchName}
                        value={b.present}
                        max={b.total}
                        percentage={b.percentage}
                        sublabel={`${b.present}/${b.total} classes`}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-text-muted italic">No attendance records found.</p>
                  )}
                </div>
              </div>

              {/* ── Test Performance Section ── */}
              <div>
                <SectionHeader icon={BookOpen} title="Test Performance" accent="#818cf8" />
                {tests.byTest.length === 0 ? (
                  <p className="text-sm text-text-muted italic">No test scores recorded yet.</p>
                ) : (
                  <div className="rounded-xl border border-border overflow-hidden">
                    {/* Header (Desktop only) */}
                    <div className="hidden sm:grid grid-cols-[1fr_auto_auto_90px] gap-2 px-4 py-2 bg-surface border-b border-border">
                      <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">Test</span>
                      <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right">Batch</span>
                      <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right">Score</span>
                      <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider text-right">%</span>
                    </div>
                    {/* Rows */}
                    <div className="divide-y divide-border">
                      {tests.byTest.map((t) => {
                        const color = getScoreColor(t.percentage);
                        return (
                          <div key={t.testId} className="flex flex-col sm:grid sm:grid-cols-[1fr_auto_auto_90px] gap-2 px-4 py-3 sm:items-center hover:bg-white/2 transition-colors relative">
                            <div className="min-w-0 pr-12 sm:pr-0">
                              <p className="text-sm font-medium text-text-primary truncate">{t.title}</p>
                              <p className="text-[11px] sm:text-xs text-text-muted mt-0.5">{t.subject} · {t.date} <span className="sm:hidden">· {t.batchName}</span></p>
                            </div>
                            
                            {/* Mobile Score Row */}
                            <div className="absolute top-3 right-4 sm:hidden flex flex-col items-end gap-1">
                              <span className="text-sm font-bold" style={{ color }}>
                                {t.percentage}%
                              </span>
                            </div>
                            <div className="sm:hidden flex items-center justify-between mt-1 pt-2 border-t border-white/5">
                              <span className="text-[11px] text-text-muted font-medium uppercase tracking-wider">Score</span>
                              <span className="text-[11px] font-medium px-2 py-0.5 bg-white/5 rounded">
                                {t.score}/{t.maxMarks}
                              </span>
                            </div>

                            {/* Desktop columns */}
                            <span className="hidden sm:block text-xs text-text-muted whitespace-nowrap text-right">{t.batchName}</span>
                            <span className="hidden sm:block text-sm text-text-secondary font-medium text-right whitespace-nowrap">
                              {t.score}/{t.maxMarks}
                            </span>
                            <div className="hidden sm:flex items-center gap-2 justify-end">
                              <div className="h-1.5 w-12 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${t.percentage}%`, background: color }} />
                              </div>
                              <span className="text-xs font-semibold min-w-[30px] text-right" style={{ color }}>
                                {t.percentage}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* ── Assignments Section ── */}
              <div>
                <SectionHeader icon={CheckSquare} title="Assignment Completion" accent="#f59e0b" />
                <div className="space-y-3">
                  {assignments.byBatch.length > 0 ? (
                    assignments.byBatch.map((b) => (
                      <ProgressBar
                        key={b.batchId}
                        label={b.batchName}
                        value={b.completed}
                        max={b.total}
                        percentage={b.percentage}
                        sublabel={`${b.completed}/${b.total} submitted`}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-text-muted italic">No assignments found.</p>
                  )}
                </div>
              </div>

              {/* ── Overall Score ── */}
              <div
                className="rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 text-center sm:text-left"
                style={{ background: "rgba(99,102,241,0.06)", borderColor: "rgba(99,102,241,0.2)" }}
              >
                <div className="shrink-0 flex items-center justify-center">
                  <RadialRing percentage={compositeScore} size={90} stroke={8} />
                </div>
                <div className="flex-1 w-full">
                  <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                    <Award size={16} className="text-accent-400" />
                    <h4 className="text-sm font-semibold text-text-primary">Overall Performance Score</h4>
                  </div>
                  <p className="text-[11px] sm:text-xs text-text-muted mb-3 sm:mb-4">Weighted composite across all metrics</p>
                  <div className="space-y-2 text-xs w-full bg-black/20 p-3 rounded-lg border border-white/5 sm:bg-transparent sm:p-0 sm:border-0 sm:space-y-1.5">
                    <div className="flex justify-between text-text-muted">
                      <span>Attendance (35%)</span>
                      <span className="font-medium" style={{ color: getScoreColor(attendance.overall.percentage) }}>
                        {attendance.overall.percentage}%
                      </span>
                    </div>
                    <div className="h-px bg-white/5 w-full sm:hidden" />
                    <div className="flex justify-between text-text-muted">
                      <span>Tests (45%)</span>
                      <span className="font-medium" style={{ color: getScoreColor(tests.overall.avgPercentage) }}>
                        {tests.overall.avgPercentage}%
                      </span>
                    </div>
                    <div className="h-px bg-white/5 w-full sm:hidden" />
                    <div className="flex justify-between text-text-muted">
                      <span>Assignments (20%)</span>
                      <span className="font-medium" style={{ color: getScoreColor(assignments.overall.percentage) }}>
                        {assignments.overall.percentage}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom spacer */}
              <div className="h-4" />
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }
      `}</style>
    </>,
    document.body
  );
}
