import { useEffect, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { FileText, Calendar as CalendarIcon, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useStudentOverviewQuery } from "@/hooks/useDashboard";
import { usePaginatedAssignmentsQuery } from "@/hooks/useAssignments";
import { useBatchDetailQuery } from "@/hooks/useBatches";
import { format } from "date-fns";
import { PageHeader, FilterBar, Skeleton, EmptyState } from "@lincly/ui-kit";

export default function StudentAssignmentsPage() {
  const user = useAuthStore((s) => s.user);
  const { data: overviewData, isLoading: loadingDashboard } = useStudentOverviewQuery();

  const batches = overviewData?.batches || [];
  const studentId = overviewData?.student?.id;

  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");

  // Set default batch when loaded
  useEffect(() => {
    if (batches.length > 0 && !selectedBatchId) {
      setSelectedBatchId(batches[0].batchId);
    }
  }, [batches, selectedBatchId]);

  // Load batch details to retrieve subjects list
  const { data: batchDetails } = useBatchDetailQuery(selectedBatchId);

  // Query paginated assignments
  const { 
    data: assignmentsPayload, 
    isLoading: loadingAssignments,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = usePaginatedAssignmentsQuery(selectedBatchId, subjectFilter || undefined);

  const assignments = useMemo(() => {
    return assignmentsPayload?.pages.flatMap(page => page.assignments) || [];
  }, [assignmentsPayload]);

  const batchOptions = useMemo(() => {
    return batches.map((b) => ({ value: b.batchId, label: b.batchName }));
  }, [batches]);

  const subjectOptions = useMemo(() => {
    return [
      { value: "", label: "All Subjects" },
      ...(batchDetails?.subjects || []).map((s) => ({ value: s.id, label: s.subjectName }))
    ];
  }, [batchDetails?.subjects]);

  if (user?.role === ROLES.TEACHER) {
    return <Navigate to="/dashboard" replace />;
  }

  // Robust loading state: wait for dashboard, selectedBatchId to populate, and assignments query to resolve if a batch exists
  const isCurrentlyLoading =
    loadingDashboard ||
    (batches.length > 0 && !selectedBatchId) ||
    (selectedBatchId && loadingAssignments);

  return (
    <div className="space-y-8 animate-fade-in pb-24">
      {/* ── Header ── */}
      <PageHeader
        title="Assignments"
        description="View your batch assignments and track which ones are marked complete."
      />

      {/* ── Filters Bar (unified) ── */}
      {batches.length > 0 && (
        <FilterBar className="bg-black-2 border border-white/5 p-4 sm:p-5 rounded-xl shadow-sm">
          {/* Batch selector — only show if multiple batches */}
          {batches.length > 1 && (
            <FilterBar.Select
              label="Batch"
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              options={batchOptions}
              disabled={loadingDashboard || batches.length === 0}
              placeholder={null}
            />
          )}
          {/* Subject filter */}
          <FilterBar.Select
            label="Subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            options={subjectOptions}
            placeholder={null}
          />
        </FilterBar>
      )}

      {/* ── Content Area ── */}
      {isCurrentlyLoading ? (
        <div className="grid gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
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
      ) : batches.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Not enrolled in any batches"
          description="You haven't been enrolled in any batches yet to view assignments."
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No assignments found"
          description="Try adjusting your filters or selecting 'All Subjects'."
        />
      ) : (
        <div className="grid gap-4">
          {assignments.map((assignment) => {
            // Check if this student's completion is marked true
            const currentStudentCompletion = assignment.completions?.find(
              (c) => String(c.studentId) === String(studentId)
            );
            const isDone = !!currentStudentCompletion?.isDone;

            return (
              <div
                key={assignment.id}
                className="bg-black-2 border border-white/5 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:border-white/10 hover:bg-white/[0.005] hover:shadow-card-hover duration-300"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-white/5 text-white/70 border border-white/5 text-xs font-semibold rounded-full">
                      {assignment.subjectName}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-white/35">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      Due: {assignment.dueDate ? format(new Date(`${assignment.dueDate}T12:00:00`), "MMM d, yyyy") : "No due date"}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white truncate">{assignment.title}</h3>
                  {assignment.description && (
                    <p className="text-sm text-white/40 line-clamp-3 md:line-clamp-2 leading-relaxed">
                      {assignment.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center self-start md:self-auto shrink-0">
                  {isDone ? (
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-accent-400/10 text-accent-400 border border-accent-400/20 text-xs font-semibold rounded-lg">
                      <CheckCircle2 className="w-4 h-4" />
                      Done
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold rounded-lg">
                      <AlertCircle className="w-4 h-4" />
                      Pending
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hasNextPage && (
        <div className="flex justify-center mt-6">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="px-6 py-2.5 bg-white/5 border border-white/5 hover:bg-white/10 text-sm font-semibold text-white rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white/50" /> Loading...
              </>
            ) : (
              "Load More"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
