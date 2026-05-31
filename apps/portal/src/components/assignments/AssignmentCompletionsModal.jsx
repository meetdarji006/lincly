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
        className="bg-[#0c0c0c] border border-white/8 rounded-2xl w-full max-w-4xl animate-scale-in flex flex-col h-[min(90vh,calc(100vh-2rem))] max-h-[min(90vh,calc(100vh-2rem))] min-w-0 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="assignment-completions-title"
      >
        {readOnly && (
          <div className="px-4 sm:px-5 py-2 border-b border-white/8 bg-white/[0.01] text-xs text-white/50 shrink-0">
            View only. Only the teacher assigned to this subject can change completion records.
          </div>
        )}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 sm:p-5 border-b border-white/8 bg-white/[0.01] shrink-0">
          <div className="min-w-0">
            <h2 id="assignment-completions-title" className="text-lg sm:text-xl font-semibold text-white">
              {readOnly ? "View completions" : "Manage completions"}
            </h2>
            {assignment ? (
              <p className="text-sm text-white/50 mt-0.5 break-words">
                <span className="font-semibold text-white/80">{assignment.title}</span>
                <span className="text-white/20"> • </span>
                <span className="font-semibold text-white/80">{assignment.subjectName}</span>
                {assignment.dueDate ? (
                  <>
                    <span className="text-white/20"> • Due </span>
                    <span className="font-semibold text-white/80">{assignment.dueDate}</span>
                  </>
                ) : null}
              </p>
            ) : (
              <div className="h-4 w-48 bg-white/5 animate-pulse rounded mt-1" />
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
            <div className="relative flex-1 sm:w-64 min-w-0">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                type="text"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-colors shrink-0 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-h-0">
          {students.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-white/35 font-light">
              <p>No students in this batch.</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-white/35 font-light">
              <p>No students found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-white/8 rounded-xl bg-white/[0.01]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/8 bg-white/[0.01]">
                    <th className="px-4 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-[40%]">
                      Student
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider text-right">
                      Assignment status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStudents.map((student) => {
                    const isDone = !!completionState[student.id];
                    return (
                      <tr key={student.id} className="hover:bg-white/[0.01] transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-white/80 truncate">{student.name}</p>
                          <p className="text-xs text-white/35 truncate mt-0.5">{student.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {readOnly ? (
                            <div className="flex justify-end">
                              <span
                                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                                  isDone
                                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-400 border-rose-500/20"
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
                                className={`px-3 py-1 text-xs font-semibold rounded-full border transition-all cursor-pointer ${
                                  isDone
                                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                    : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white"
                                }`}
                              >
                                Done
                              </button>
                              <button
                                type="button"
                                onClick={() => setDone(student.id, false)}
                                className={`px-3 py-1 text-xs font-semibold rounded-full border transition-all cursor-pointer ${
                                  !isDone
                                    ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                                    : "bg-white/5 text-white/40 border-white/5 hover:bg-white/10 hover:text-white"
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

        <div className="p-4 sm:p-5 border-t border-white/8 flex justify-end gap-2 bg-white/[0.01] shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={saveMutation.isPending}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white/60 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {readOnly ? "Close" : "Cancel"}
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saveMutation.isPending || !assignment || students.length === 0}
              className="flex items-center gap-2 px-5 py-1.5 rounded-lg text-sm font-semibold bg-white text-black hover:bg-white/90 transition-all duration-300 disabled:opacity-50 cursor-pointer"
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
