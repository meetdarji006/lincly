import { useEffect, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { Users, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useBatchesQuery, useBatchDetailQuery } from "@/hooks/useBatches";
import { MaterialsTab } from "@/components/materials/MaterialsTab";
import { PageHeader, FilterBar, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function TeacherMaterialsPage() {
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

  if (user?.role === ROLES.STUDENT) {
    return (
      <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
        <PageHeader
          title="Materials"
          description="Browsing class materials from the portal will be available here in a future update."
        />
        <EmptyState
          icon={Users}
          title="Materials Portal Coming Soon"
          description="Browsing class materials from the portal will be available in an upcoming release."
        />
      </div>
    );
  }

  if (user?.role !== ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
      <PageHeader
        title="Materials"
        description="Share PDFs and images with your batch. Filter by upload date (defaults to the last seven days), file type, or 'My uploads only'."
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton.Card height={110} />
            <Skeleton.Card height={110} />
            <Skeleton.Card height={110} />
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
      
      {batch && !loadingBatch && !isError && <MaterialsTab batch={batch} />}
    </div>
  );
}
