import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Users, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useBatchesQuery, useBatchDetailQuery } from "@/hooks/useBatches";
import { TestsTab } from "@/components/tests/TestsTab";
import { CreateTestModal } from "@/components/tests/CreateTestModal";
import { TestMarksModal } from "@/components/tests/TestMarksModal";
import { PageHeader, FilterBar, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function TeacherTestsPage() {
  const user = useAuthStore((s) => s.user);
  const [batchId, setBatchId] = useState("");
  const [isCreateTestModalOpen, setIsCreateTestModalOpen] = useState(false);
  const [marksModal, setMarksModal] = useState(null);

  const { data: batches = [], isLoading: loadingBatches } = useBatchesQuery();
  const { data: batch, isLoading: loadingBatch, isError } = useBatchDetailQuery(batchId);

  const batchOptions = useMemo(() => {
    return batches.map((b) => ({
      value: b.id,
      label: `${b.name} · ${b.standard}`,
    }));
  }, [batches]);

  const managedSubjectNames = useMemo(() => {
    const subs = batch?.subjects ?? [];
    const tid = user?.teacherId;
    if (!tid) return new Set();
    return new Set(
      subs
        .filter((s) => String(s.teacher?.id ?? "") === String(tid))
        .map((s) => (s.subjectName ?? "").trim().toLowerCase())
        .filter(Boolean)
    );
  }, [batch?.subjects, user?.teacherId]);

  const subjectsForCreateModal = useMemo(() => {
    const subs = batch?.subjects ?? [];
    const tid = user?.teacherId;
    if (!tid) return [];
    return subs.filter((s) => String(s.teacher?.id ?? "") === String(tid));
  }, [batch?.subjects, user?.teacherId]);

  useEffect(() => {
    if (!batchId && batches.length === 1) {
      setBatchId(batches[0].id);
    }
  }, [batchId, batches]);

  useEffect(() => {
    setIsCreateTestModalOpen(false);
    setMarksModal(null);
  }, [batchId]);

  if (user?.role !== ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
      <PageHeader
        title="Tests"
        description="Schedule tests for subjects you teach in each batch and enter marks. You can always view marks for other teachers' tests in batches you're assigned to."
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
            <Skeleton.Card height={150} />
            <Skeleton.Card height={150} />
            <Skeleton.Card height={150} />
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
      
      {batch && !loadingBatch && !isError && (
        <TestsTab
          batchId={batch.id}
          managedSubjectNames={managedSubjectNames}
          onAssign={() => setIsCreateTestModalOpen(true)}
          onManageMarks={(testId, readOnly) => setMarksModal({ testId, readOnly })}
        />
      )}

      {isCreateTestModalOpen && batch && (
        <CreateTestModal
          batchId={batch.id}
          batchSubjects={subjectsForCreateModal}
          onClose={() => setIsCreateTestModalOpen(false)}
        />
      )}

      {marksModal && batch && (
        <TestMarksModal
          batchId={batch.id}
          testId={marksModal.testId}
          readOnly={marksModal.readOnly}
          onClose={() => setMarksModal(null)}
        />
      )}
    </div>
  );
}
