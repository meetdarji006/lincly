import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Loader2, TrendingUp } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useStudentOverviewQuery } from "@/hooks/useDashboard";
import { StudentTestsTab } from "@/components/tests/StudentTestsTab";
import CustomSelect from "@/components/ui/CustomSelect";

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
    <div className="space-y-8 animate-fade-in-up">
      <div className="pb-4 border-b border-white/5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Tests & Performance</h1>
        <p className="hidden sm:block text-white/40 text-sm mt-2 max-w-2xl leading-relaxed">
          View your test marks and overall performance across all subjects.
        </p>
      </div>

      {batches.length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white/[0.02] border border-white/8 p-4 sm:p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2.5 text-white/60 shrink-0">
            <div className="p-1.5 rounded-lg bg-white/5 border border-white/8 text-white/60">
              <TrendingUp className="w-4 h-4" />
            </div>
            <label className="text-sm font-semibold tracking-wide">
              Select Batch
            </label>
          </div>
          <CustomSelect
            value={selectedBatchId}
            onChange={setSelectedBatchId}
            options={batchOptions}
            placeholder="Select a batch"
            disabled={loadingDashboard || batches.length === 0}
            className="w-full max-w-md sm:ml-2"
          />
        </div>
      )}

      {isCurrentlyLoading ? (
        <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
          <Loader2 className="h-10 w-10 animate-spin text-white/60" />
          <span className="text-sm font-medium text-white/40">Loading...</span>
        </div>
      ) : batches.length === 0 ? (
        <div className="text-center py-12 bg-white/[0.02] border border-white/8 rounded-2xl text-white/35 font-light">
          <p>You are not currently enrolled in any batches.</p>
        </div>
      ) : selectedBatchId ? (
        <StudentTestsTab batchId={selectedBatchId} />
      ) : null}
    </div>
  );
}
