import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { 
  useStudentOverviewQuery, 
  useStudentLedgerQuery, 
  useStudentTestPerformanceQuery, 
  useStudentLeaderboardQuery, 
  useTeacherBatchesQuery,
  useTeacherOverviewQuery
} from "@/hooks/useDashboard";
import TeacherBatchAnalysis from "@/components/dashboard/TeacherBatchAnalysis";
import AttendanceHero from "@/components/dashboard/AttendanceHero";
import AttendancePulseCard from "@/components/dashboard/AttendancePulseCard";
import AttendanceLedgerCard from "@/components/dashboard/AttendanceLedgerCard";
import TestPerformanceCard from "@/components/dashboard/TestPerformanceCard";
import BatchLeaderboardCard from "@/components/dashboard/BatchLeaderboardCard";
import { Link } from "react-router-dom";
import { Loader2, Users, BookOpen, ClipboardCheck, TrendingUp, ArrowRight } from "lucide-react";

function StatCard({ icon: Icon, label, value, linkTo, linkLabel }) {
  return (
    <div className="group rounded-2xl border border-white/8 bg-white/[0.02] p-6 hover:bg-white/[0.035] hover:border-white/12 transition-all duration-200 flex flex-col justify-between min-h-[160px] animate-scale-in">
      <div>
        <div className="w-9 h-9 rounded-xl bg-white/6 border border-white/8 flex items-center justify-center mb-5">
          <Icon size={16} className="text-white/50" />
        </div>
        <p className="text-xs text-white/35 font-semibold uppercase tracking-wider mb-1">{label}</p>
        <p className="text-4xl font-bold text-white tracking-tight">{value}</p>
      </div>
      <Link
        to={linkTo}
        className="flex items-center gap-1 text-xs text-white/35 hover:text-white/60 transition-colors mt-5 w-fit"
      >
        {linkLabel}
        <ArrowRight size={12} />
      </Link>
    </div>
  );
}

export default function Overview() {
  const user = useAuthStore((s) => s.user);
  const isTeacher = user?.role === ROLES.TEACHER;

  const { data: overviewData, isLoading: loadingOverview, error: overviewError } = useStudentOverviewQuery({ enabled: !isTeacher });
  const { data: ledgerData, isLoading: loadingLedger } = useStudentLedgerQuery({ enabled: !isTeacher });
  const { data: testPerfData, isLoading: loadingTestPerf } = useStudentTestPerformanceQuery({ enabled: !isTeacher });
  const { data: leaderboardData, isLoading: loadingLeaderboard } = useStudentLeaderboardQuery({ enabled: !isTeacher });
  const { data: teacherData, isLoading: loadingTeacher } = useTeacherBatchesQuery({ enabled: isTeacher });
  const { data: teacherOverview, isLoading: loadingTeacherOverview } = useTeacherOverviewQuery({ enabled: isTeacher });

  const isLoading = isTeacher
    ? (loadingTeacher || loadingTeacherOverview)
    : (loadingOverview || loadingLedger || loadingTestPerf || loadingLeaderboard);

  return (
    <div className="space-y-10 animate-fade-in-up pb-24 lg:pb-0">
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          Hello, {user?.name?.split(" ")[0] || "there"}
        </h1>
        <p className="text-sm text-white/35 mt-1.5 max-w-xl">
          {isTeacher
            ? "Track performance analytics, attendance, and tests across all your active batches."
            : "Track your classes, attendance, assignments, and performance from your institute."}
        </p>
      </div>

      {!isTeacher && (
        <>
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
              <Loader2 className="h-10 w-10 animate-spin text-white/60" />
              <span className="text-sm font-medium text-white/40">Loading your dashboard…</span>
            </div>
          )}

          {overviewError && !isLoading && (
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-6 text-center text-sm">
              <p className="text-white/80 font-medium">Failed to load dashboard data.</p>
              <p className="text-white/35 mt-1">Please try refreshing the page.</p>
            </div>
          )}

          {!isLoading && !overviewError && overviewData && (
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 auto-rows-max">
              {/* Row 1: Hero & Leaderboard */}
              <div className="md:col-span-1 xl:col-span-2">
                <AttendanceHero data={overviewData.attendance} />
              </div>

              <div className="md:col-span-1 xl:col-span-2">
                <BatchLeaderboardCard data={leaderboardData?.leaderboard} />
              </div>

              {/* Row 2 & 3: Ledger (Left), Pulse & Performance (Right) */}
              <div className="md:col-span-2 xl:col-span-2 md:row-span-2">
                <AttendanceLedgerCard data={{ records: ledgerData?.ledger }} />
              </div>

              <div className="md:col-span-1 xl:col-span-2">
                <AttendancePulseCard
                  thisMonth={overviewData.pulse?.currentMonth ?? 0}
                  lastMonth={overviewData.pulse?.previousMonth ?? 0}
                />
              </div>

              {testPerfData?.testPerformance && (
                <div className="md:col-span-1 xl:col-span-2">
                  <TestPerformanceCard data={testPerfData.testPerformance} />
                </div>
              )}
            </div>
          )}
        </>
      )}

      {isTeacher && (
        <div className="space-y-10 pt-2 animate-fade-in-up">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
              <Loader2 className="h-10 w-10 animate-spin text-white/60" />
              <span className="text-sm font-medium text-white/40">Loading your dashboard…</span>
            </div>
          ) : (
            <>
              {/* Stat Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <StatCard
                  icon={Users}
                  label="Total Students"
                  value={teacherOverview?.totalStudents ?? 0}
                  linkTo="/dashboard/students"
                  linkLabel="View student directory"
                />
                <StatCard
                  icon={BookOpen}
                  label="Active Batches"
                  value={teacherOverview?.totalBatches ?? 0}
                  linkTo="/dashboard"
                  linkLabel="View active batches"
                />
                <StatCard
                  icon={ClipboardCheck}
                  label="Avg Attendance"
                  value={`${teacherOverview?.avgAttendance ?? 0}%`}
                  linkTo="/dashboard/attendance"
                  linkLabel="Track attendance"
                />
                <StatCard
                  icon={TrendingUp}
                  label="Avg Test Score"
                  value={`${teacherOverview?.avgTestScore ?? 0}%`}
                  linkTo="/dashboard/tests"
                  linkLabel="Record test marks"
                />
              </div>

              <div className="h-[1px] bg-white/5 w-full my-8" />

              {/* Batch analysis list */}
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-white tracking-tight">Batch Analysis</h2>
                  <p className="text-sm text-white/35 mt-1.5 max-w-xl">
                    Detailed attendance and test metrics breakdown across all your assigned batches.
                  </p>
                </div>
                
                <TeacherBatchAnalysis analysis={teacherData?.analysis} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
