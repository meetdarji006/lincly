import { useAuthStore } from "@/stores/auth-store";
import { useBatchesQuery } from "@/hooks/useBatches";
import { useOwnerOverviewQuery, useOwnerBatchesQuery } from "@/hooks/useDashboard";
import OwnerBatchAnalysis from "@/components/dashboard/OwnerBatchAnalysis";
import { Users, BookOpen, UserCog } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader, StatCard, Skeleton } from "@lincly/ui-kit";

export default function Overview() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const { data: batches = [], isLoading: loadingBatches } = useBatchesQuery();
  const { data: overview, isLoading: loadingOverview } = useOwnerOverviewQuery();
  const { data: analysisData, isLoading: loadingAnalysis } = useOwnerBatchesQuery();

  const isLoading = loadingBatches || loadingOverview || loadingAnalysis;
  const totalStudents = overview?.totalStudents ?? 0;
  const totalTeachers = overview?.totalTeachers ?? 0;

  if (isLoading) {
    return (
      <div className="space-y-10 animate-fade-in">
        <PageHeader
          title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}`}
          description="Manage your institute's batches, students, teachers, and track performance."
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton.Card height={148} />
          <Skeleton.Card height={148} />
          <Skeleton.Card height={148} />
        </div>
        <div className="pt-6 border-t border-white/5 space-y-4">
          <Skeleton.Heading width="15%" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton.Card height={160} />
            <Skeleton.Card height={160} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fade-in">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}`}
        description="Manage your institute's batches, students, teachers, and track performance."
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={Users}
          label="Total Students"
          value={totalStudents}
          onClick={() => navigate("/dashboard/students")}
        />
        <StatCard
          icon={BookOpen}
          label="Active Batches"
          value={batches.length}
          onClick={() => navigate("/dashboard/batches")}
        />
        <StatCard
          icon={UserCog}
          label="Total Teachers"
          value={totalTeachers}
          onClick={() => navigate("/dashboard/teachers")}
        />
      </div>

      {/* Batch analysis */}
      <div className="pt-6 border-t border-white/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight">Batch Performance</h2>
            <p className="text-sm text-white/35 mt-0.5 font-medium">
              Attendance and test performance across all active batches.
            </p>
          </div>
          <span className="text-[10px] text-white/25 font-bold bg-white/5 border border-white/5 px-2 py-1 rounded w-fit">
            Last updated: Just now
          </span>
        </div>
        <OwnerBatchAnalysis analysis={analysisData?.analysis} />
      </div>
    </div>
  );
}
