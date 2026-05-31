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

  const filteredStudents = studentsWithMarks.filter(
    (m) =>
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

    saveMarksMutation.mutate({ batchId, testId, marks: payloadMarks }, { onSuccess: onClose });
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="bg-[#0c0c0c] border border-white/8 rounded-2xl w-full max-w-4xl animate-scale-in flex flex-col h-[min(90vh,calc(100vh-2rem))] max-h-[min(90vh,calc(100vh-2rem))] min-w-0 overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-marks-modal-title"
      >
        {readOnly && (
          <div className="px-4 sm:px-5 py-2 border-b border-white/8 bg-white/[0.01] text-xs text-white/50 shrink-0">
            View only. Only the teacher assigned to this subject in the batch can create or change marks.
          </div>
        )}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 sm:p-5 border-b border-white/8 bg-white/[0.01] shrink-0">
          <div className="min-w-0">
            <h2 id="test-marks-modal-title" className="text-lg sm:text-xl font-semibold text-white">
              {readOnly ? "View marks" : "Manage marks"}
            </h2>
            {test ? (
              <p className="text-sm text-white/50 mt-0.5 break-words">
                <span className="font-semibold text-white/80">{test.title}</span> • {test.subjectName} • Max:{" "}
                <span className="font-semibold text-white/80">{test.maxMarks}</span>
              </p>
            ) : (
              <div className="h-4 w-40 bg-white/5 animate-pulse rounded mt-1" />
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
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-white/35 font-light">
              <div className="w-8 h-8 border-2 border-white/30 border-t-transparent rounded-full animate-spin mb-3" />
              <p>Loading students...</p>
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
                    <th className="px-4 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-1/3">
                      Student
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider w-1/4">
                      Marks Obtained
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-white/35 uppercase tracking-wider">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStudents.map(({ student }) => {
                    const markData = marksState[student.id] || { marksObtained: "", remarks: "" };
                    const isOverMax =
                      markData.marksObtained !== "" && Number(markData.marksObtained) > (test?.maxMarks || Infinity);

                    return (
                      <tr key={student.id} className="hover:bg-white/[0.01] transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-white/80 truncate">{student.name}</p>
                          <p className="text-xs text-white/35 truncate mt-0.5">{student.email}</p>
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
                              className={`w-full max-w-[120px] px-3 py-1.5 bg-white/[0.02] border ${
                                readOnly
                                  ? "border-white/5 text-white/40 cursor-default opacity-80"
                                  : isOverMax
                                    ? "border-rose-500 text-rose-400 focus:border-rose-500"
                                    : "border-white/8 focus:border-white/20 text-white"
                              } rounded-lg text-sm outline-none transition-all duration-300`}
                              placeholder={`/${test?.maxMarks}`}
                            />
                            {isOverMax && !readOnly && (
                              <span className="text-[10px] text-rose-400 mt-0.5">Max {test?.maxMarks}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={markData.remarks}
                            onChange={(e) => handleMarkChange(student.id, "remarks", e.target.value)}
                            readOnly={readOnly}
                            className={`w-full px-3 py-1.5 bg-white/[0.02] border rounded-lg text-sm outline-none ${
                              readOnly
                                ? "border-white/5 text-white/40 cursor-default opacity-80"
                                : "border-white/8 focus:border-white/20 text-white"
                            } transition-all duration-300`}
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

        <div className="p-4 sm:p-5 border-t border-white/8 flex justify-end gap-2 bg-white/[0.01] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            {readOnly ? "Close" : "Cancel"}
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saveMarksMutation.isPending || !test}
              className="flex items-center gap-2 px-5 py-1.5 rounded-lg text-sm font-semibold bg-white text-black hover:bg-white/90 transition-all duration-300 disabled:opacity-50 cursor-pointer"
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
