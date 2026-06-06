import { useEffect, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { Users, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useBatchesQuery, useBatchDetailQuery } from "@/hooks/useBatches";
import { AttendanceTab } from "@/components/attendance/AttendanceTab";
import { PageHeader, FilterBar, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function TeacherAttendancePage() {
  const user = useAuthStore((s) => s.user);
  const [batchId, setBatchId] = useState("");
  const { data: batches = [], isLoading: loadingBatches } = useBatchesQuery();
  const { data: batch, isLoading: loadingBatch, isError } = useBatchDetailQuery(batchId);

  useEffect(() => {
    if (!batchId && batches.length === 1) {
      setBatchId(batches[0].id);
    }
  }, [batchId, batches]);

  const batchOptions = useMemo(() => {
    return batches.map((b) => ({ value: b.id, label: `${b.name} · ${b.standard}` }));
  }, [batches]);

  if (user?.role !== ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
      <PageHeader
        title="Attendance"
        description="Choose one of your assigned batches, pick the date, and mark student attendance—only batches you're assigned to are available here."
      />

      {batches.length > 0 && (
        <FilterBar className="bg-black-2 border border-white/5 p-4 sm:p-5 rounded-xl shadow-sm">
          <FilterBar.Select
            label="Select Batch"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            options={batchOptions}
            placeholder="Select a batch"
            disabled={loadingBatches}
          />
        </FilterBar>
      )}

      {!loadingBatches && batches.length === 0 && (
        <EmptyState
          icon={Users}
          title="No assigned batches"
          description="You are not currently assigned to any active batches."
        />
      )}

      {batchId && loadingBatch && (
        <div className="space-y-4 animate-pulse">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <Skeleton className="h-6 w-32 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
          <div className="grid gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="bg-black-2 border border-white/5 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-3 flex-1">
                  <Skeleton className="h-5 w-1/3 rounded-md" />
                  <Skeleton className="h-4 w-2/3 rounded-md" />
                </div>
                <Skeleton className="h-7 w-20 rounded-lg shrink-0" />
              </div>
            ))}
          </div>
        </div>
      )}
      
      {batchId && !loadingBatch && isError && (
        <EmptyState
          icon={AlertCircle}
          title="Could not load batch"
          description="We encountered an error loading this batch. You may not have access."
        />
      )}
      
      {batch && !loadingBatch && !isError && <AttendanceTab batch={batch} />}
    </div>
  );
}
