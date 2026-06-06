import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { Users, AlertCircle } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useBatchesQuery, useBatchDetailQuery } from "@/hooks/useBatches";
import { AssignmentsTab } from "@/components/assignments/AssignmentsTab";
import { PageHeader, FilterBar, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function TeacherAssignmentsPage() {
  const user = useAuthStore((s) => s.user);
  const [batchId, setBatchId] = useState("");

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

  const assignableSubjects = useMemo(() => {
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

  if (user?.role === ROLES.STUDENT) {
    return (
      <div className="space-y-8 animate-fade-in pb-24 lg:pb-0">
        <PageHeader
          title="Assignments"
          description="Your assignment inbox and submission tracking will be available here in a future update."
        />
        <EmptyState
          icon={Users}
          title="Student Inbox Coming Soon"
          description="Inbox and submission tracking for student assignments will be available in an upcoming release."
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
        title="Assignments"
        description="Create and track daily assignments for your subjects. View other teachers' assignments in the same batch. Use 'My assignments only' to focus on yours."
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
          title="No active batches"
          description="You are not currently assigned to any active batches."
        />
      )}

      {batchId && loadingBatch && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <Skeleton className="h-6 w-32 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
          <div className="grid gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="bg-black-2 border border-white/5 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex gap-2 items-center">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-4 w-24 rounded-md" />
                  </div>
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
      
      {batch && !loadingBatch && !isError && (
        <AssignmentsTab batch={batch} managedSubjectNames={managedSubjectNames} assignableSubjects={assignableSubjects} />
      )}
    </div>
  );
}
