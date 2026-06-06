import { useMemo, useState, useEffect } from "react";
import { FileText, Plus, Trash2, Edit3, Calendar as CalendarIcon, Eye, Loader2 } from "lucide-react";
import { ROLES } from "@lincly/shared/constants";
import { Skeleton } from "@lincly/ui-kit";
import { format } from "date-fns";
import { usePaginatedAssignmentsQuery, useDeleteAssignmentMutation } from "@/hooks/useAssignments";
import { CreateAssignmentModal } from "@/components/batch-detail/create-assignment-modal";
import { AssignmentCompletionsModal } from "@/components/batch-detail/assignment-completions-modal";

function completionMapFromList(completions) {
  const m = {};
  for (const c of completions || []) {
    m[c.studentId] = !!c.isDone;
  }
  return m;
}

export function AssignmentsTab({ batch, managedSubjectNames, assignableSubjects }) {
  const [subjectFilter, setSubjectFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [myAssignmentsOnly, setMyAssignmentsOnly] = useState(false);
  const [completionsModal, setCompletionsModal] = useState(null);

  const canManageSubject = (subjectName) =>
    managedSubjectNames.has((subjectName ?? "").trim().toLowerCase());
  const canCreateAssignments = assignableSubjects.length > 0;

  const batchSubjectIdParam = subjectFilter || undefined;
  const { 
    data: assignmentsPayload, 
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = usePaginatedAssignmentsQuery(batch.id, batchSubjectIdParam);
  
  const allAssignments = useMemo(() => {
    return assignmentsPayload?.pages.flatMap(page => page.assignments) || [];
  }, [assignmentsPayload]);

  const assignments = useMemo(() => {
    if (!myAssignmentsOnly) return allAssignments;
    const norm = (n) => (n ?? "").trim().toLowerCase();
    return allAssignments.filter((a) => managedSubjectNames.has(norm(a.subjectName)));
  }, [allAssignments, myAssignmentsOnly, managedSubjectNames]);

  const deleteMutation = useDeleteAssignmentMutation();

  useEffect(() => {
    setSubjectFilter("");
    setCreateOpen(false);
    setCompletionsModal(null);
    setMyAssignmentsOnly(false);
  }, [batch.id]);

  const handleDelete = (assignmentId) => {
    if (!confirm("Remove this assignment and all completion records for it?")) return;
    deleteMutation.mutate({ batchId: batch.id, assignmentId });
  };

  const totalStudents = batch.students?.length || 0;

  return (
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden shadow-lg backdrop-blur min-w-0 max-w-full">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-white/5 gap-4 sm:gap-0 bg-white/[0.01]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <FileText size={18} className="text-accent-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">Assignments</h2>
            <span className="hidden sm:inline-flex px-2.5 py-0.5 bg-white/5 border border-white/5 text-white/50 text-xs rounded-full font-semibold tabular-nums">
              {assignments.length}
              {myAssignmentsOnly && allAssignments.length !== assignments.length ? (
                <span className="text-white/30 font-normal">/{allAssignments.length}</span>
              ) : null}
            </span>
          </div>
          {/* Mobile Create Button */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            disabled={!canCreateAssignments}
            className="sm:hidden flex items-center gap-1.5 px-3 py-1.5 bg-accent-500 hover:bg-accent-600 disabled:bg-white/5 disabled:text-white/20 text-white text-xs font-semibold rounded-lg shadow-soft transition-all"
          >
            <Plus size={14} />
            New
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 w-full sm:w-auto mt-3 sm:mt-0">
          <button
            type="button"
            onClick={() => setMyAssignmentsOnly((v) => !v)}
            className={`px-3 py-2 sm:py-1.5 text-xs sm:text-[11px] font-semibold rounded-lg border transition-all cursor-pointer shadow-soft whitespace-nowrap w-full sm:w-auto ${
              myAssignmentsOnly
                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white/60"
            }`}
          >
            {myAssignmentsOnly ? "All Assignments" : "My assignments only"}
          </button>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full sm:w-[160px] px-3 py-2 sm:py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-accent-400 cursor-pointer"
          >
            <option value="" className="bg-black text-white">All subjects</option>
            {(batch.subjects || []).map((s) => (
              <option key={s.id} value={s.id} className="bg-black text-white">
                {s.subjectName}
              </option>
            ))}
          </select>
          {/* Desktop Create Button */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            disabled={!canCreateAssignments}
            title={
              canCreateAssignments
                ? undefined
                : "You can only create assignments for subjects you teach in this batch"
            }
            className="hidden sm:flex items-center justify-center gap-1.5 px-4 py-1.5 bg-accent-500 hover:bg-accent-600 disabled:bg-white/5 disabled:text-white/20 text-white text-sm font-semibold rounded-lg shadow-soft transition-all cursor-pointer shrink-0"
          >
            <Plus size={16} />
            New
          </button>
        </div>
      </div>

      {!canCreateAssignments && (
        <div className="px-5 py-2.5 border-b border-white/5 bg-black/10 text-xs text-white/50 leading-relaxed font-medium">
          You can <span className="text-white font-semibold">view</span> completions for every assignment. You can{" "}
          <span className="text-white font-semibold">create or edit</span> assignments only for subjects where you are
          the assigned teacher.
        </div>
      )}

      {!batch.students?.length ? (
        <div className="px-5 py-12 text-center text-sm text-white/35">No students in this batch yet.</div>
      ) : isLoading ? (
        <div className="p-5 grid gap-4 grid-cols-1 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton.Card key={i} height={180} />
          ))}
        </div>
      ) : allAssignments.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35">
          No assignments for this date
          {subjectFilter ? " in the selected subject" : ""}.
          {canCreateAssignments && <span className="block mt-2 text-xs">Use New to add one for your subject.</span>}
        </div>
      ) : assignments.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-white/35 max-w-md mx-auto">
          {myAssignmentsOnly ? (
            <>
              <p>No assignments for your subjects with this filter.</p>
              <button
                type="button"
                onClick={() => setMyAssignmentsOnly(false)}
                className="mt-3 text-accent-400 text-sm font-semibold hover:underline cursor-pointer"
              >
                Show all assignments
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Assignment</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Subject</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider">Progress</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/40 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => {
                  const doneByStudent = completionMapFromList(a.completions);
                  const doneCount = Object.values(doneByStudent).filter(Boolean).length;
                  const editable = canManageSubject(a.subjectName);
                  return (
                    <tr
                      key={a.id}
                      className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group"
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-white">{a.title}</p>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-white/45 font-medium">
                          <CalendarIcon size={12} className="text-accent-400" />
                          {a.dueDate ? format(new Date(`${a.dueDate}T12:00:00`), "MMM d, yyyy") : "—"}
                        </div>
                        {a.description ? (
                          <p className="text-xs text-white/40 mt-1.5 line-clamp-2 leading-relaxed">{a.description}</p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-white font-semibold">{a.subjectName}</td>
                      <td className="px-5 py-3.5 text-sm text-white/60 font-medium">
                        <span className="px-2.5 py-0.5 bg-white/5 border border-white/5 rounded-full text-xs font-semibold">{doneCount}/{totalStudents} done</span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => setCompletionsModal({ assignment: a, readOnly: !editable })}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 hover:border-white/20 text-white hover:bg-white/10 rounded-lg transition-all text-xs font-semibold cursor-pointer shadow-soft"
                          >
                            {editable ? <Edit3 size={14} className="text-accent-400" /> : <Eye size={14} className="text-blue-400" />}
                            {editable ? "Manage completions" : "View completions"}
                          </button>
                          {editable && (
                            <button
                              type="button"
                              onClick={() => handleDelete(a.id)}
                              className="text-rose-400/60 hover:text-rose-400 p-1.5 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/10 transition-all duration-200 cursor-pointer"
                              title="Delete assignment"
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="sm:hidden divide-y divide-border/50">
            {assignments.map((a) => {
              const doneByStudent = completionMapFromList(a.completions);
              const doneCount = Object.values(doneByStudent).filter(Boolean).length;
              const editable = canManageSubject(a.subjectName);
              return (
                <div key={a.id} className="p-4 relative">
                  <div className="mb-2">
                    <p className="text-sm font-medium text-text-primary">{a.title}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-text-muted flex-wrap">
                      <span className="flex items-center gap-1">
                        <CalendarIcon size={12} />
                        {a.dueDate ? format(new Date(`${a.dueDate}T12:00:00`), "MMM d, yyyy") : "—"}
                      </span>
                      <span>
                        {doneCount}/{totalStudents} done
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-accent-500 mb-2">{a.subjectName}</p>
                  {a.description ? <p className="text-xs text-text-secondary mb-3 line-clamp-3">{a.description}</p> : null}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompletionsModal({ assignment: a, readOnly: !editable })}
                      className="flex-1 flex justify-center items-center gap-1.5 py-1.5 bg-surface border border-border text-text-secondary rounded-md text-xs font-medium"
                    >
                      {editable ? <Edit3 size={14} /> : <Eye size={14} />}
                      {editable ? "Manage" : "View"}
                    </button>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => handleDelete(a.id)}
                        className="p-1.5 border border-border text-error/70 rounded-md"
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          
          {hasNextPage && (
            <div className="flex justify-center mt-6 mb-4">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-6 py-2.5 bg-surface-hover border border-border hover:bg-surface-elevated text-sm font-semibold rounded-xl transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading...
                  </>
                ) : (
                  "Load More"
                )}
              </button>
            </div>
          )}
        </>
      )}

      {allAssignments.length > 0 && assignments.length === 0 && myAssignmentsOnly && (
        <div className="sm:hidden px-4 py-10 text-center text-sm text-text-muted">
          <p>No assignments for your subjects.</p>
          <button
            type="button"
            onClick={() => setMyAssignmentsOnly(false)}
            className="mt-3 text-accent-400 text-sm font-medium hover:underline"
          >
            Show all assignments
          </button>
        </div>
      )}

      {createOpen && (
        <CreateAssignmentModal
          batchId={batch.id}
          assignableSubjects={assignableSubjects}
          defaultDueDate={new Date().toISOString().split("T")[0]}
          onClose={() => setCreateOpen(false)}
        />
      )}

      {completionsModal && (
        <AssignmentCompletionsModal
          batchId={batch.id}
          batch={batch}
          assignment={completionsModal.assignment}
          readOnly={completionsModal.readOnly}
          onClose={() => setCompletionsModal(null)}
        />
      )}
    </div>
  );
}
