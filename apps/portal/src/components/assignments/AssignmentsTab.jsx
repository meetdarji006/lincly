import { useMemo, useState, useEffect } from "react";
import { FileText, Plus, Trash2, Edit3, Calendar as CalendarIcon, Eye, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { usePaginatedAssignmentsQuery, useDeleteAssignmentMutation } from "@/hooks/useAssignments";
import { CreateAssignmentModal } from "@/components/assignments/CreateAssignmentModal";
import { AssignmentCompletionsModal } from "@/components/assignments/AssignmentCompletionsModal";
import CustomSelect from "@/components/ui/CustomSelect";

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

  const subjectOptions = useMemo(() => {
    const list = [{ value: "", label: "All subjects" }];
    (batch.subjects || []).forEach((s) => {
      list.push({ value: s.id, label: s.subjectName });
    });
    return list;
  }, [batch.subjects]);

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
    <div className="bg-white/[0.02] border border-white/8 rounded-2xl overflow-hidden min-w-0 max-w-full">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-5 py-4 border-b border-white/8 gap-4 sm:gap-0 bg-white/[0.01]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <FileText size={18} className="text-white/60 shrink-0" />
            <h2 className="text-base sm:text-lg font-semibold text-white truncate">Assignments</h2>
            <span className="hidden sm:inline-flex px-2 py-0.5 bg-white/5 text-white/40 text-xs rounded-full font-medium tabular-nums">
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
            className="sm:hidden flex items-center gap-1.5 px-3 py-1.5 bg-white text-black text-xs font-semibold rounded-lg transition-all disabled:opacity-50 cursor-pointer"
          >
            <Plus size={14} />
            New
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 w-full sm:w-auto mt-3 sm:mt-0">
          <button
            type="button"
            onClick={() => setMyAssignmentsOnly((v) => !v)}
            className={`px-3 py-2 sm:py-1.5 text-xs sm:text-[11px] font-semibold rounded-lg border transition-all cursor-pointer whitespace-nowrap w-full sm:w-auto ${
              myAssignmentsOnly
                ? "bg-white/10 text-white border-white/20"
                : "bg-white/5 text-white/50 border-white/8 hover:bg-white/10 hover:text-white"
            }`}
          >
            {myAssignmentsOnly ? "All Assignments" : "My assignments only"}
          </button>
          
          <div className="w-full sm:w-[160px]">
            <CustomSelect
              value={subjectFilter}
              onChange={setSubjectFilter}
              options={subjectOptions}
              placeholder="All subjects"
              variant="sm"
            />
          </div>
          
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
            className="hidden sm:flex items-center justify-center gap-1.5 px-4 py-1.5 bg-white text-black hover:bg-white/90 text-sm font-semibold rounded-lg transition-all duration-300 disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <Plus size={16} />
            New
          </button>
        </div>
      </div>

      {!canCreateAssignments && (
        <div className="px-4 sm:px-5 py-2.5 border-b border-white/8 bg-white/[0.01] text-xs text-white/50 leading-relaxed">
          You can <span className="text-white font-medium">view</span> completions for every assignment. You can{" "}
          <span className="text-white font-medium">create or edit</span> assignments only for subjects where you are
          the assigned teacher.
        </div>
      )}

      {!batch.students?.length ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light">No students in this batch yet.</div>
      ) : isLoading ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light">Loading assignments…</div>
      ) : allAssignments.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light">
          No assignments found{subjectFilter ? " for the selected subject" : ""}.
          {canCreateAssignments && <span className="block mt-2 text-xs text-white/40">Use New to add one for your subject.</span>}
        </div>
      ) : assignments.length === 0 ? (
        <div className="px-4 py-12 text-center text-sm text-white/35 font-light max-w-md mx-auto">
          {myAssignmentsOnly ? (
            <>
              <p className="mb-3">No assignments for your subjects with this filter.</p>
              <button
                type="button"
                onClick={() => setMyAssignmentsOnly(false)}
                className="text-white/60 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg transition-all cursor-pointer"
              >
                Show all assignments
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto hidden sm:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.01]">
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Assignment</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Subject</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Progress</th>
                  <th className="px-5 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => {
                  const doneByStudent = completionMapFromList(a.completions);
                  const doneCount = Object.values(doneByStudent).filter(Boolean).length;
                  const editable = canManageSubject(a.subjectName);
                  const isAllDone = totalStudents > 0 && doneCount === totalStudents;
                  const isSomeDone = doneCount > 0;
                  return (
                    <tr
                      key={a.id}
                      className="border-b border-white/5 last:border-0 hover:bg-white/[0.01] transition-colors group"
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-medium text-white/80">{a.title}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-white/35">
                          <CalendarIcon size={12} />
                          {a.dueDate ? format(new Date(`${a.dueDate}T12:00:00`), "MMM d, yyyy") : "—"}
                        </div>
                        {a.description ? (
                          <p className="text-xs text-white/50 mt-1 line-clamp-2">{a.description}</p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-white/80 font-medium">{a.subjectName}</td>
                      <td className="px-5 py-3.5 text-sm">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                            isAllDone
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : isSomeDone
                                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                : "bg-white/5 text-white/40 border-white/5"
                          }`}
                        >
                          {doneCount}/{totalStudents} done
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setCompletionsModal({ assignment: a, readOnly: !editable })}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/8 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-xs font-medium cursor-pointer"
                          >
                            {editable ? <Edit3 size={14} /> : <Eye size={14} />}
                            {editable ? "Manage completions" : "View completions"}
                          </button>
                          {editable && (
                            <button
                              type="button"
                              onClick={() => handleDelete(a.id)}
                              className="text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 transition-all p-1.5 rounded-lg cursor-pointer"
                              title="Delete assignment"
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 size={16} />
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

          <div className="sm:hidden divide-y divide-white/5">
            {assignments.map((a) => {
              const doneByStudent = completionMapFromList(a.completions);
              const doneCount = Object.values(doneByStudent).filter(Boolean).length;
              const editable = canManageSubject(a.subjectName);
              const isAllDone = totalStudents > 0 && doneCount === totalStudents;
              const isSomeDone = doneCount > 0;
              return (
                <div key={a.id} className="p-4 relative hover:bg-white/[0.005]">
                  <div className="mb-2">
                    <p className="text-sm font-medium text-white/80">{a.title}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-white/35 flex-wrap">
                      <span className="flex items-center gap-1">
                        <CalendarIcon size={12} />
                        {a.dueDate ? format(new Date(`${a.dueDate}T12:00:00`), "MMM d, yyyy") : "—"}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          isAllDone
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : isSomeDone
                              ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                              : "bg-white/5 text-white/40 border-white/5"
                        }`}
                      >
                        {doneCount}/{totalStudents} done
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-white/60 mb-2">{a.subjectName}</p>
                  {a.description ? <p className="text-xs text-white/50 mb-3 line-clamp-3">{a.description}</p> : null}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompletionsModal({ assignment: a, readOnly: !editable })}
                      className="flex-1 flex justify-center items-center gap-1.5 py-1.5 bg-white/5 border border-white/8 text-white/70 hover:text-white hover:bg-white/10 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      {editable ? <Edit3 size={14} /> : <Eye size={14} />}
                      {editable ? "Manage" : "View"}
                    </button>
                    {editable && (
                      <button
                        type="button"
                        onClick={() => handleDelete(a.id)}
                        className="p-1.5 text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 rounded-lg cursor-pointer"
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
                className="px-6 py-2.5 bg-white/5 border border-white/8 hover:bg-white/10 text-sm font-semibold rounded-xl transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer text-white"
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
        </>
      )}

      {allAssignments.length > 0 && assignments.length === 0 && myAssignmentsOnly && (
        <div className="sm:hidden px-4 py-12 text-center text-sm text-white/35 font-light">
          <p>No assignments for your subjects.</p>
          <button
            type="button"
            onClick={() => setMyAssignmentsOnly(false)}
            className="mt-3 text-white/60 hover:text-white text-xs font-semibold px-3 py-1.5 bg-white/5 border border-white/8 rounded-lg transition-all cursor-pointer"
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
