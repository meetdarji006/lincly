import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Search, CheckCircle2 } from "lucide-react";
import { useSaveAssignmentCompletionsMutation } from "@/hooks/useAssignments";

function completionMapFromList(completions) {
  const m = {};
  for (const c of completions || []) {
    m[c.studentId] = !!c.isDone;
  }
  return m;
}

export function AssignmentCompletionsModal({ batchId, batch, assignment, readOnly = false, onClose }) {
  const saveMutation = useSaveAssignmentCompletionsMutation();
  const [search, setSearch] = useState("");
  const [completionState, setCompletionState] = useState({});

  const completionsKey = assignment?.completions?.length
    ? assignment.completions
        .map((c) => `${c.studentId}:${c.isDone}`)
        .sort()
        .join("|")
    : "";

  const studentIdsKey = (batch?.students || [])
    .map((s) => s.id)
    .sort()
    .join(",");

  useEffect(() => {
    if (!assignment?.id || !batch?.students?.length) return;
    const doneMap = completionMapFromList(assignment.completions);
    const initial = {};
    for (const s of batch.students) {
      initial[s.id] = !!doneMap[s.id];
    }
    setCompletionState(initial);
  }, [assignment?.id, completionsKey, studentIdsKey]);

  const students = batch?.students || [];
  const filteredStudents = students.filter(
    (s) =>
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase())
  );

  const setDone = (studentId, isDone) => {
    if (readOnly) return;
    setCompletionState((prev) => ({ ...prev, [studentId]: isDone }));
  };

  const handleSave = () => {
    if (!assignment || readOnly) return;
    const records = students.map((s) => ({
      studentId: s.id,
      isDone: !!completionState[s.id],
    }));

    saveMutation.mutate({ batchId, assignmentId: assignment.id, records }, { onSuccess: onClose });
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="bg-surface-elevated border border-border rounded-[var(--radius-lg)] w-full max-w-4xl animate-scale-in flex flex-col h-[min(90vh,calc(100vh-2rem))] max-h-[min(90vh,calc(100vh-2rem))] min-w-0 overflow-hidden shadow-[var(--shadow-soft)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="web-assignment-completions-title"
      >
        {readOnly && (
          <div className="px-4 sm:px-5 py-2 border-b border-border bg-accent-400/5 text-xs text-text-secondary shrink-0">
            View only. Only the teacher assigned to this subject can change completion records.
          </div>
        )}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 sm:p-5 border-b border-border bg-surface/50 shrink-0">
          <div className="min-w-0">
            <h2 id="web-assignment-completions-title" className="text-lg sm:text-xl font-semibold text-text-primary">
              {readOnly ? "View completions" : "Manage completions"}
            </h2>
            {assignment ? (
              <p className="text-sm text-text-secondary mt-0.5 break-words">
                <span className="font-medium text-text-primary">{assignment.title}</span>
                <span className="text-text-muted"> • </span>
                <span className="font-medium text-text-primary">{assignment.subjectName}</span>
                {assignment.dueDate ? (
                  <>
                    <span className="text-text-muted"> • Due </span>
                    <span className="font-medium text-text-primary">{assignment.dueDate}</span>
                  </>
                ) : null}
              </p>
            ) : (
              <div className="h-4 w-48 bg-surface-hover animate-pulse rounded mt-1" />
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
            <div className="relative flex-1 sm:w-64 min-w-0">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors shrink-0"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-h-0">
          {students.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-text-muted">
              <p>No students in this batch.</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-text-muted">
              <p>No students found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-border rounded-[var(--radius-md)]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-surface/50">
                    <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider w-[40%]">
                      Student
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider text-right">
                      Assignment status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredStudents.map((student) => {
                    const isDone = !!completionState[student.id];
                    return (
                      <tr key={student.id} className="hover:bg-surface-hover/30 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-text-primary truncate">{student.name}</p>
                          <p className="text-xs text-text-muted truncate">{student.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {readOnly ? (
                            <div className="flex justify-end">
                              <span
                                className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
                                  isDone
                                    ? "bg-success/15 text-success border-success/30"
                                    : "bg-error/10 text-error border-error/25"
                                }`}
                              >
                                {isDone ? "Done" : "Not done"}
                              </span>
                            </div>
                          ) : (
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setDone(student.id, true)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                                  isDone
                                    ? "bg-success/15 text-success border-success/30"
                                    : "bg-surface text-text-muted border-border hover:bg-surface-hover"
                                }`}
                              >
                                Done
                              </button>
                              <button
                                type="button"
                                onClick={() => setDone(student.id, false)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                                  !isDone
                                    ? "bg-error/10 text-error border-error/25"
                                    : "bg-surface text-text-muted border-border hover:bg-surface-hover"
                                }`}
                              >
                                Not done
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2 bg-surface/50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saveMutation.isPending}
            className="px-4 py-2 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors disabled:opacity-50"
          >
            {readOnly ? "Close" : "Cancel"}
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saveMutation.isPending || !assignment || students.length === 0}
              className="flex items-center gap-2 px-5 py-2 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
            >
              {saveMutation.isPending ? (
                "Saving..."
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Save completions
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
