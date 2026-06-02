import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Search, CheckCircle2 } from "lucide-react";
import { useTestDetailQuery, useSaveTestMarksMutation } from "@/hooks/useTests";

export function TestMarksModal({ batchId, testId, readOnly = false, onClose }) {
  const { data, isLoading } = useTestDetailQuery(batchId, testId);
  const saveMarksMutation = useSaveTestMarksMutation();
  
  const [search, setSearch] = useState("");
  const [marksState, setMarksState] = useState({});

  useEffect(() => {
    if (data?.marks) {
      const initialMarks = {};
      data.marks.forEach((m) => {
        initialMarks[m.student.id] = {
          marksObtained: m.marksObtained !== null ? m.marksObtained : "",
          remarks: m.remarks || "",
        };
      });
      setMarksState(initialMarks);
    }
  }, [data]);

  const test = data?.test;
  const studentsWithMarks = data?.marks || [];

  const filteredStudents = studentsWithMarks.filter((m) =>
    m.student.name?.toLowerCase().includes(search.toLowerCase()) ||
    m.student.email?.toLowerCase().includes(search.toLowerCase())
  );

  const handleMarkChange = (studentId, field, value) => {
    setMarksState((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value,
      },
    }));
  };

  const handleSave = () => {
    if (!test) return;

    // Build the payload
    const payloadMarks = Object.entries(marksState).map(([studentId, markData]) => {
      let numericMarks = null;
      if (markData.marksObtained !== "") {
        numericMarks = Number(markData.marksObtained);
      }
      return {
        studentId,
        marksObtained: numericMarks,
        remarks: markData.remarks,
      };
    });

    saveMarksMutation.mutate(
      { batchId, testId, marks: payloadMarks },
      { onSuccess: onClose }
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50">
      <div className="bg-surface-elevated border border-border rounded-t-[20px] sm:rounded-[var(--radius-lg)] w-full sm:max-w-4xl animate-scale-in flex flex-col h-[90vh]">
        {readOnly && (
          <div className="px-4 sm:px-5 py-2 border-b border-border bg-accent-400/5 text-xs text-text-secondary shrink-0">
            View only. Only the teacher assigned to this subject in the batch can create or change marks.
          </div>
        )}
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 sm:p-5 border-b border-border bg-surface/50">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-text-primary">
              {readOnly ? "View marks" : "Manage marks"}
            </h2>
            {test ? (
              <p className="text-sm text-text-secondary mt-0.5">
                <span className="font-medium text-text-primary">{test.title}</span> • {test.subjectName} • Max: <span className="font-medium text-text-primary">{test.maxMarks}</span>
              </p>
            ) : (
              <div className="h-4 w-40 bg-surface-hover animate-pulse rounded mt-1"></div>
            )}
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search students..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-surface-input border border-border rounded-[var(--radius-md)] text-sm text-text-primary outline-none focus:border-accent-400"
              />
            </div>
            <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-full transition-colors hidden sm:block">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-text-muted">
              <div className="w-8 h-8 border-2 border-accent-500 border-t-transparent rounded-full animate-spin mb-3"></div>
              <p>Loading students...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-text-muted">
              <p>No students found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-border rounded-[var(--radius-md)]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-surface/50">
                    <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider w-1/3">Student</th>
                    <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider w-1/4">Marks Obtained</th>
                    <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase tracking-wider">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredStudents.map(({ student }) => {
                    const markData = marksState[student.id] || { marksObtained: "", remarks: "" };
                    const isOverMax = markData.marksObtained !== "" && Number(markData.marksObtained) > (test?.maxMarks || Infinity);
                    
                    return (
                      <tr key={student.id} className="hover:bg-surface-hover/30 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-text-primary truncate">{student.name}</p>
                          <p className="text-xs text-text-muted truncate">{student.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <input
                              type="number"
                              min="0"
                              max={test?.maxMarks}
                              value={markData.marksObtained}
                              onChange={(e) => handleMarkChange(student.id, "marksObtained", e.target.value)}
                              readOnly={readOnly}
                              className={`w-full max-w-[120px] px-3 py-1.5 bg-surface-input border ${
                                readOnly
                                  ? "border-border/80 text-text-secondary cursor-default opacity-90"
                                  : isOverMax
                                    ? "border-error text-error focus:border-error"
                                    : "border-border focus:border-accent-400"
                              } rounded-md text-sm outline-none`}
                              placeholder={`/${test?.maxMarks}`}
                            />
                            {isOverMax && !readOnly && <span className="text-[10px] text-error mt-0.5">Max {test?.maxMarks}</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={markData.remarks}
                            onChange={(e) => handleMarkChange(student.id, "remarks", e.target.value)}
                            readOnly={readOnly}
                            className={`w-full px-3 py-1.5 bg-surface-input border rounded-md text-sm outline-none ${
                              readOnly
                                ? "border-border/80 text-text-secondary cursor-default opacity-90"
                                : "border-border focus:border-accent-400"
                            }`}
                            placeholder="Optional remark..."
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2 bg-surface/50 mt-auto">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            {readOnly ? "Close" : "Cancel"}
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saveMarksMutation.isPending || !test}
              className="flex items-center gap-2 px-5 py-2 sm:py-2 rounded-[var(--radius-md)] text-sm font-medium bg-accent-500 text-white hover:bg-accent-600 transition-colors disabled:opacity-50"
            >
              {saveMarksMutation.isPending ? (
                "Saving..."
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Save Marks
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
