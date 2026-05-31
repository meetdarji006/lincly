import { useAuthStore } from "@/stores/auth-store";
import { useBatchesQuery } from "@/hooks/useBatches";
import { useOwnerOverviewQuery, useOwnerBatchesQuery } from "@/hooks/useDashboard";
import OwnerBatchAnalysis from "@/components/dashboard/OwnerBatchAnalysis";
import { Users, BookOpen, UserCog, Loader2, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

function StatCard({ icon: Icon, label, value, linkTo, linkLabel }) {
  return (
    <div className="group rounded-2xl border border-white/8 bg-white/[0.02] p-6 hover:bg-white/[0.035] hover:border-white/12 transition-all duration-200 flex flex-col justify-between min-h-[160px]">
      <div>
        <div className="w-9 h-9 rounded-xl bg-white/6 border border-white/8 flex items-center justify-center mb-5">
          <Icon size={16} className="text-white/50" />
        </div>
        <p className="text-xs text-white/35 font-medium uppercase tracking-widest mb-1">{label}</p>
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

  const { data: batches = [], isLoading: loadingBatches } = useBatchesQuery();
  const { data: overview, isLoading: loadingOverview } = useOwnerOverviewQuery();
  const { data: analysisData, isLoading: loadingAnalysis } = useOwnerBatchesQuery();

  const isLoading = loadingBatches || loadingOverview || loadingAnalysis;
  const totalStudents = overview?.totalStudents ?? 0;
  const totalTeachers = overview?.totalTeachers ?? 0;

  return (
    <div className="space-y-10 animate-fade-in-up">
      {/* Header */}
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-2xl font-semibold text-white tracking-tight">
          Welcome back, {user?.name?.split(" ")[0] || "Admin"}
        </h1>
        <p className="text-sm text-white/35 mt-1.5 max-w-xl">
          Manage your institute's batches, students, teachers, and track performance.
        </p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
          <Loader2 className="h-10 w-10 animate-spin text-white/60" />
          <span className="text-sm font-medium text-white/40">Loading dashboard…</span>
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              icon={Users}
              label="Total Students"
              value={totalStudents}
              linkTo="/dashboard/students"
              linkLabel="Manage students"
            />
            <StatCard
              icon={BookOpen}
              label="Active Batches"
              value={batches.length}
              linkTo="/dashboard/batches"
              linkLabel="Manage batches"
            />
            <StatCard
              icon={UserCog}
              label="Total Teachers"
              value={totalTeachers}
              linkTo="/dashboard/teachers"
              linkLabel="Manage teachers"
            />
          </div>

          {/* Batch analysis */}
          <div className="pt-6 border-t border-white/5">
            <h2 className="text-base font-semibold text-white mb-1">Batch Performance</h2>
            <p className="text-sm text-white/35 mb-6">
              Attendance and test performance across all active batches.
            </p>
            <OwnerBatchAnalysis analysis={analysisData?.analysis} />
          </div>
        </>
      )}
    </div>
  );
}
