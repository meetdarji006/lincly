import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useStudentOverviewQuery } from "@/hooks/useDashboard";
import { StudentTestsTab } from "@/components/tests/StudentTestsTab";
import { PageHeader, FilterBar, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function StudentTestsPage() {
  const user = useAuthStore((s) => s.user);
  const { data: overviewData, isLoading: loadingDashboard } = useStudentOverviewQuery();

  const batches = overviewData?.batches || [];
  const [selectedBatchId, setSelectedBatchId] = useState("");

  const batchOptions = useMemo(() => {
    return batches.map((b) => ({
      value: b.batchId,
      label: b.batchName,
    }));
  }, [batches]);

  useEffect(() => {
    if (batches.length > 0 && !selectedBatchId) {
      setSelectedBatchId(batches[0].batchId);
    }
  }, [batches, selectedBatchId]);

  if (user?.role === ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  const isCurrentlyLoading = loadingDashboard || (batches.length > 0 && !selectedBatchId);

  return (
    <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
      <PageHeader
        title="Tests & Performance"
        description="View your test marks and overall performance across all subjects."
      />

      {batches.length > 1 && (
        <FilterBar className="bg-black-2 border border-white/5 p-4 sm:p-5 rounded-xl shadow-sm">
          <FilterBar.Select
            label="Select Batch"
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            options={batchOptions}
            placeholder="Select a batch"
            disabled={loadingDashboard || batches.length === 0}
          />
        </FilterBar>
      )}

      {isCurrentlyLoading ? (
        <div className="space-y-4 animate-pulse">
          <Skeleton className="h-6 w-32 rounded-md" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton.Card height={120} />
            <Skeleton.Card height={120} />
          </div>
        </div>
      ) : batches.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="Not enrolled in any batches"
          description="You haven't been added to any batches yet. Contact your administrator."
        />
      ) : selectedBatchId ? (
        <StudentTestsTab batchId={selectedBatchId} />
      ) : null}
    </div>
  );
}
