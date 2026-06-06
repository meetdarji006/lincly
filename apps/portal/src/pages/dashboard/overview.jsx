import React from "react";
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
import { useNavigate } from "react-router-dom";
import { Users, BookOpen, ClipboardCheck, TrendingUp, AlertCircle } from "lucide-react";
import { PageHeader, StatCard, EmptyState, Skeleton } from "@lincly/ui-kit";

export default function Overview() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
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

  const greetingName = user?.name?.split(" ")[0] || "there";

  // ─── Loading Skeletons ───
  if (isLoading) {
    return (
      <div className="space-y-10 animate-fade-in pb-24 lg:pb-0">
        <PageHeader
          title={`Hello, ${greetingName}`}
          description={
            isTeacher
              ? "Track performance analytics, attendance, and tests across all your active batches."
              : "Track your classes, attendance, assignments, and performance from your institute."
          }
        />
        {isTeacher ? (
          <div className="space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <Skeleton.Card height={148} />
              <Skeleton.Card height={148} />
              <Skeleton.Card height={148} />
              <Skeleton.Card height={148} />
            </div>
            <div className="h-[1px] bg-white/5 w-full my-8" />
            <div className="space-y-4">
              <Skeleton.Heading width="20%" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Skeleton.Card height={160} />
                <Skeleton.Card height={160} />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
            <div className="md:col-span-1 xl:col-span-2">
              <Skeleton.Card height={200} />
            </div>
            <div className="md:col-span-1 xl:col-span-2">
              <Skeleton.Card height={200} />
            </div>
            <div className="md:col-span-2 xl:col-span-2">
              <Skeleton.Card height={240} />
            </div>
            <div className="md:col-span-1 xl:col-span-2">
              <Skeleton.Card height={120} />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ─── Error Screen ───
  if (overviewError && !isLoading) {
    return (
      <div className="space-y-10 animate-fade-in pb-24 lg:pb-0">
        <PageHeader title={`Hello, ${greetingName}`} />
        <EmptyState
          icon={AlertCircle}
          title="Failed to load dashboard data"
          description="We encountered an error loading your performance metrics. Please verify network or reload."
          action={
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer"
            >
              Reload Dashboard
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fade-in pb-24 lg:pb-0">
      <PageHeader
        title={`Hello, ${greetingName}`}
        description={
          isTeacher
            ? "Track performance analytics, attendance, and tests across all your active batches."
            : "Track your classes, attendance, assignments, and performance from your institute."
        }
      />

      {/* ─── Student View ─── */}
      {!isTeacher && overviewData && (
        <>
          {overviewData.batches?.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Not enrolled in any batches"
              description="You haven't been added to a batch yet. Contact your institute admin to get enrolled."
            />
          ) : (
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

      {/* ─── Teacher View ─── */}
      {isTeacher && (
        <div className="space-y-10 pt-2">
          {/* Stat Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <StatCard
              icon={Users}
              label="Total Students"
              value={teacherOverview?.totalStudents ?? 0}
              onClick={() => navigate("/dashboard/students")}
            />
            <StatCard
              icon={BookOpen}
              label="Active Batches"
              value={teacherOverview?.totalBatches ?? 0}
              onClick={() => navigate("/dashboard")}
            />
            <StatCard
              icon={ClipboardCheck}
              label="Avg Attendance"
              value={`${teacherOverview?.avgAttendance ?? 0}%`}
              onClick={() => navigate("/dashboard/attendance")}
            />
            <StatCard
              icon={TrendingUp}
              label="Avg Test Score"
              value={`${teacherOverview?.avgTestScore ?? 0}%`}
              onClick={() => navigate("/dashboard/tests")}
            />
          </div>

          <div className="h-[1px] bg-white/5 w-full my-8" />

          {/* Batch analysis list */}
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-white tracking-tight">Batch Analysis</h2>
              <p className="text-sm text-white/35 mt-1 font-medium leading-relaxed max-w-xl">
                Detailed attendance and test metrics breakdown across all your assigned batches.
              </p>
            </div>
            
            <TeacherBatchAnalysis analysis={teacherData?.analysis} />
          </div>
        </div>
      )}
    </div>
  );
}
