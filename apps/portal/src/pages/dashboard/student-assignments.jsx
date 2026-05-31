import { useEffect, useState, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { ChevronDown, FileText, Calendar as CalendarIcon, CheckCircle2, AlertCircle, Loader2, BookOpen } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";
import { useStudentOverviewQuery } from "@/hooks/useDashboard";
import { usePaginatedAssignmentsQuery } from "@/hooks/useAssignments";
import { useBatchDetailQuery } from "@/hooks/useBatches";
import { format } from "date-fns";
import CustomSelect from "@/components/ui/CustomSelect";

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
  const { data: batchDetails, isLoading: loadingBatchDetails } = useBatchDetailQuery(selectedBatchId);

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
    <div className="space-y-8 animate-fade-in-up pb-24">
      {/* ── Header ── */}
      <div className="pb-4 border-b border-white/5">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Assignments</h1>
        <p className="hidden sm:block text-white/40 text-sm mt-2 max-w-2xl leading-relaxed">
          View your daily batch assignments, tasks, and see whether they are marked as completed by your teacher.
        </p>
      </div>

      {/* ── Selectors/Filters Bar ── */}
      {batches.length > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-white/[0.02] border border-white/8 p-4 sm:p-5 rounded-2xl shadow-sm mb-6">
          <div className="flex items-center gap-2.5 text-white/60 shrink-0">
            <div className="p-1.5 rounded-lg bg-white/5 border border-white/8 text-white/60">
              <BookOpen className="w-4 h-4" />
            </div>
            <label className="text-sm font-semibold tracking-wide">
              Select Batch
            </label>
          </div>
          <CustomSelect
            value={selectedBatchId}
            onChange={setSelectedBatchId}
            options={batchOptions}
            disabled={loadingDashboard || batches.length === 0}
            className="flex-1 w-full max-w-md sm:ml-2 animate-scale-in"
          />
        </div>
      )}

      <div className="bg-white/[0.02] border border-white/8 p-4 sm:p-5 rounded-2xl shadow-sm mb-6 max-w-sm">
        {/* Subject Filter */}
        <div className="flex flex-col gap-1.5">
          <CustomSelect
            label="Subject Filter"
            value={subjectFilter}
            onChange={setSubjectFilter}
            options={subjectOptions}
            className="w-full"
          />
        </div>
      </div>

      {/* ── Content Area ── */}
      {isCurrentlyLoading ? (
        <div className="flex flex-col items-center justify-center py-32 w-full gap-3 text-white/30">
          <Loader2 className="h-10 w-10 animate-spin text-white/60" />
          <span className="text-sm font-medium text-white/40">Loading assignments...</span>
        </div>
      ) : batches.length === 0 ? (
        <div className="text-center py-12 bg-white/[0.02] border border-white/8 rounded-2xl text-white/35 font-light">
          <p>You are not currently enrolled in any batches.</p>
        </div>
      ) : assignments.length === 0 ? (
        <div className="text-center py-16 bg-white/[0.02] border border-white/8 rounded-2xl text-white/35 font-light">
          <FileText className="w-12 h-12 text-white/30 mx-auto mb-3" />
          <p className="text-white/60 font-semibold">No assignments found</p>
          <p className="text-white/30 text-xs mt-1">Try adjusting your filters or selecting "All Subjects".</p>
        </div>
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
                className="bg-white/[0.02] border border-white/8 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:bg-white/[0.03]"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-white/5 text-white/70 border border-white/8 text-xs font-semibold rounded-full">
                      {assignment.subjectName}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-white/35">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      Due: {assignment.dueDate ? format(new Date(`${assignment.dueDate}T12:00:00`), "MMM d, yyyy") : "No due date"}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white/80 truncate">{assignment.title}</h3>
                  {assignment.description && (
                    <p className="text-sm text-white/50 line-clamp-3 md:line-clamp-2 leading-relaxed">
                      {assignment.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center self-start md:self-auto shrink-0">
                  {isDone ? (
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold rounded-lg">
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
          
          {hasNextPage && (
            <div className="flex justify-center mt-6">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-6 py-2.5 bg-white/5 border border-white/8 hover:bg-white/10 text-sm font-semibold text-white rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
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
      )}
    </div>
  );
}
