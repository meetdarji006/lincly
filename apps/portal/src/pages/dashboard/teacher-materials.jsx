import { useEffect, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { ChevronDown, Users, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useBatchesQuery, useBatchDetailQuery } from "@/hooks/useBatches";
import { MaterialsTab } from "@/components/materials/MaterialsTab";
import CustomSelect from "@/components/ui/CustomSelect";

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
      <div className="space-y-8 animate-fade-in-up max-w-xl pb-24 lg:pb-0">
        <div className="pb-4 border-b border-white/5">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Materials</h1>
          <p className="hidden sm:block text-white/40 text-sm mt-2 leading-relaxed">
            Browsing class materials from the portal will be available here in a future update.
          </p>
        </div>
      </div>
    );
  }

  if (user?.role !== ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in-up pb-24 lg:pb-0">
      <div className="pb-4 border-b border-white/5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Materials</h1>
        <p className="hidden sm:block text-white/40 text-sm mt-2 max-w-2xl leading-relaxed">
          Share PDFs and images with your batch. Filter by upload date (defaults to the last seven days), file type,
          or <span className="text-white/60 font-semibold">My uploads only</span>.
        </p>
      </div>

      {batches.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white/[0.02] border border-white/8 p-4 sm:p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2.5 text-white/60 shrink-0">
            <div className="p-1.5 rounded-lg bg-white/5 border border-white/8 text-white/50">
              <Users className="w-4 h-4" />
            </div>
            <label htmlFor="teacher-materials-batch" className="text-sm font-semibold tracking-wide">
              Select Batch
            </label>
          </div>
          <CustomSelect
            value={batchId}
            onChange={setBatchId}
            options={batchOptions}
            placeholder="Select a batch"
            disabled={loadingBatches}
            className="flex-1 w-full max-w-md sm:ml-2"
          />
        </div>
      )}

      {!loadingBatches && batches.length === 0 && (
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-8 text-center text-sm">
          <p className="text-white/35 font-light">You are not currently assigned to any active batches.</p>
        </div>
      )}

      {batchId && loadingBatch && (
        <div className="flex flex-col items-center justify-center py-20 w-full gap-2.5 text-white/30">
          <Loader2 className="h-8 w-8 animate-spin text-white/60" />
          <span className="text-xs font-semibold text-white/40">Loading batch details...</span>
        </div>
      )}
      
      {batchId && !loadingBatch && isError && (
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-8 text-center text-sm text-rose-400/90 font-medium">
          Could not load this batch. You may not have access.
        </div>
      )}
      
      {batch && !loadingBatch && !isError && <MaterialsTab batch={batch} />}
    </div>
  );
}
